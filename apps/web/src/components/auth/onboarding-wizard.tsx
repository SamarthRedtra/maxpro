'use client';

import {useEffect, useMemo, useState} from 'react';
import {useLocale} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {Check} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {FrappeError} from '@/lib/frappe/client';
import {frappeApi} from '@/lib/frappe-repository';
import type {PlanId} from '@/lib/gemini-product';

const STEPS = ['entry', 'orgType', 'account', 'legal', 'organization', 'plan'] as const;
type Step = (typeof STEPS)[number];

const ORG_TYPES = [
  {id: 'agency', en: 'Real estate agency', ar: 'وكالة عقارية'},
  {id: 'landlord', en: 'Private landlord', ar: 'مالك خاص'},
  {id: 'broker', en: 'Independent broker', ar: 'وسيط مستقل'},
  {id: 'developer', en: 'Developer', ar: 'مطور عقاري'},
  {id: 'property-manager', en: 'Property manager', ar: 'مدير عقارات'},
] as const;

const PLANS: {id: PlanId; en: string; ar: string; hintEn: string; hintAr: string}[] = [
  {id: 'starter', en: 'Starter', ar: 'المبتدئ', hintEn: 'Trial · 3 listings', hintAr: 'تجربة · 3 إعلانات'},
  {id: 'pro', en: 'Pro', ar: 'احترافي', hintEn: 'Growing teams', hintAr: 'فرق متنامية'},
  {id: 'enterprise', en: 'Enterprise', ar: 'مؤسسي', hintEn: 'High volume', hintAr: 'حجم كبير'},
];

const errorText = (e: unknown) => (e instanceof FrappeError || e instanceof Error ? e.message : String(e));

function safeNext(next: string | null, locale: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : `/${locale}/workspace/setup`;
}

function Shell({title, intro, children}: {title: string; intro: string; children: React.ReactNode}) {
  return (
    <main id="main-content">
      <section className="px-public-heading"><div className="container"><h1>{title}</h1><p>{intro}</p></div></section>
      <div className="container px-information-layout">
        <div className="px-info-editorial"><section><p>{intro}</p></section></div>
        {children}
      </div>
    </main>
  );
}

function Stepper({current, ar}: {current: number; ar: boolean}) {
  const labels = ar
    ? ['البداية', 'النوع', 'الحساب', 'الموافقات', 'المؤسسة', 'الباقة']
    : ['Start', 'Type', 'Account', 'Legal', 'Organization', 'Plan'];
  return (
    <ol className="px-onboarding-steps" aria-label={ar ? 'خطوات التسجيل' : 'Registration steps'}>
      {labels.map((label, i) => (
        <li key={label} className={i <= current ? 'active' : ''} aria-current={i === current ? 'step' : undefined}>
          <span aria-hidden="true">{i < current ? <Check size={14}/> : i + 1}</span>
          <small>{label}</small>
        </li>
      ))}
    </ol>
  );
}

export function OnboardingWizard() {
  const ar = useLocale() === 'ar';
  const locale = useLocale();
  const params = useSearchParams();
  const t = (en: string, arabic: string) => (ar ? arabic : en);

  const [step, setStep] = useState<Step>('entry');
  const [launchCountry, setLaunchCountry] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [seekerNotice, setSeekerNotice] = useState(false);

  const [form, setForm] = useState({
    organization_type: 'agency',
    full_name: '',
    email: '',
    password: '',
    organization_name: '',
    organization_name_ar: '',
    country: 'QA',
    plan_code: 'starter' as PlanId,
    terms: false,
    privacy: false,
    marketing: false,
    whatsapp_contact: false,
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm({...form, [k]: val});
  };

  useEffect(() => {
    frappeApi.launchConfig().then(c => {
      if (c.launchCountry) {
        setLaunchCountry(c.launchCountry);
        setForm(f => ({...f, country: c.launchCountry!}));
      }
    }).catch(() => {});
  }, []);

  const stepIndex = useMemo(() => STEPS.indexOf(step), [step]);
  const qaOnly = launchCountry === 'QA';

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await frappeApi.signup({
        full_name: form.full_name,
        email: form.email.trim().toLowerCase(),
        password: form.password,
        organization_name: form.organization_name,
        organization_name_ar: form.organization_name_ar,
        organization_type: form.organization_type,
        country: form.country,
        plan_code: form.plan_code,
        consents: {
          terms: form.terms,
          privacy: form.privacy,
          marketing: form.marketing,
          whatsapp_contact: form.whatsapp_contact,
        },
      });
      window.location.href = safeNext(params.get('next'), locale);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const intro = t(
    'Create your advertiser account step by step. You will land in a guided setup checklist after signup.',
    'أنشئ حساب المعلن خطوة بخطوة. ستنتقل إلى قائمة إعداد موجهة بعد التسجيل.',
  );

  return (
    <Shell title={t('Create your account', 'إنشاء حسابك')} intro={intro}>
      <div className="px-info-form px-onboarding-wizard">
        <Stepper current={stepIndex} ar={ar}/>
        {error && <p role="alert" className="px-form-feedback">{error}</p>}

        {step === 'entry' && (
          <>
            <h2>{t('How will you use MaxPro?', 'كيف ستستخدم ماكس برو؟')}</h2>
            <div className="px-onboarding-choices">
              <button type="button" className="px-button px-button-dark" onClick={() => {setSeekerNotice(false); setStep('orgType');}}>
                {t('List or manage properties', 'عرض أو إدارة العقارات')}
              </button>
              <button type="button" className="px-button" onClick={() => setSeekerNotice(true)}>
                {t('I am looking for a property', 'أبحث عن عقار')}
              </button>
            </div>
            {seekerNotice && (
              <p className="px-form-feedback">{t('Buyer and tenant accounts are coming in a later release. Continue as an advertiser to try MaxPro today.', 'حسابات المشترين والمستأجرين ستتوفر لاحقاً. تابع كمعلن لتجربة ماكس برو اليوم.')}</p>
            )}
          </>
        )}

        {step === 'orgType' && (
          <>
            <h2>{t('Organization type', 'نوع المؤسسة')}</h2>
            <div className="px-field-grid">
              {ORG_TYPES.map(o => (
                <label key={o.id} className={`px-choice-card ${form.organization_type === o.id ? 'selected' : ''}`}>
                  <input type="radio" name="organization_type" value={o.id} checked={form.organization_type === o.id} onChange={set('organization_type')}/>
                  {ar ? o.ar : o.en}
                </label>
              ))}
            </div>
            <div className="px-form-actions">
              <button type="button" className="px-button" onClick={() => setStep('entry')}>{t('Back', 'رجوع')}</button>
              <button type="button" className="px-button px-button-dark" onClick={() => setStep('account')}>{t('Continue', 'متابعة')}</button>
            </div>
          </>
        )}

        {step === 'account' && (
          <>
            <h2>{t('Your account', 'حسابك')}</h2>
            <label className="px-field">{t('Full name', 'الاسم الكامل')}<input required maxLength={140} autoComplete="name" value={form.full_name} onChange={set('full_name')}/></label>
            <label className="px-field">{t('Work email', 'البريد الإلكتروني')}<input type="email" required autoComplete="email" value={form.email} onChange={set('email')}/></label>
            <label className="px-field">{t('Password (min. 10 characters)', 'كلمة المرور (10 أحرف على الأقل)')}<input type="password" required minLength={10} autoComplete="new-password" value={form.password} onChange={set('password')}/></label>
            <div className="px-form-actions">
              <button type="button" className="px-button" onClick={() => setStep('orgType')}>{t('Back', 'رجوع')}</button>
              <button type="button" className="px-button px-button-dark" disabled={!form.full_name || !form.email || form.password.length < 10} onClick={() => setStep('legal')}>{t('Continue', 'متابعة')}</button>
            </div>
          </>
        )}

        {step === 'legal' && (
          <>
            <h2>{t('Legal & communications', 'القانونية والتواصل')}</h2>
            <label className="px-field px-checkbox"><input type="checkbox" checked={form.terms} onChange={set('terms')}/>{t('I accept the Terms of Service', 'أوافق على شروط الخدمة')}</label>
            <label className="px-field px-checkbox"><input type="checkbox" checked={form.privacy} onChange={set('privacy')}/>{t('I accept the Privacy Policy', 'أوافق على سياسة الخصوصية')}</label>
            <label className="px-field px-checkbox"><input type="checkbox" checked={form.marketing} onChange={set('marketing')}/>{t('Send me product updates (optional)', 'أرسل لي تحديثات المنتج (اختياري)')}</label>
            <label className="px-field px-checkbox"><input type="checkbox" checked={form.whatsapp_contact} onChange={set('whatsapp_contact')}/>{t('Contact me on WhatsApp about my account (optional)', 'تواصل معي عبر واتساب بخصوص حسابي (اختياري)')}</label>
            <div className="px-form-actions">
              <button type="button" className="px-button" onClick={() => setStep('account')}>{t('Back', 'رجوع')}</button>
              <button type="button" className="px-button px-button-dark" disabled={!form.terms || !form.privacy} onClick={() => setStep('organization')}>{t('Continue', 'متابعة')}</button>
            </div>
          </>
        )}

        {step === 'organization' && (
          <>
            <h2>{t('Organization details', 'تفاصيل المؤسسة')}</h2>
            <label className="px-field">{t('Organization name', 'اسم المؤسسة')}<input required maxLength={160} value={form.organization_name} onChange={set('organization_name')}/></label>
            <label className="px-field">{t('Organization name (Arabic)', 'اسم المؤسسة بالعربية')}<input dir="rtl" maxLength={160} value={form.organization_name_ar} onChange={set('organization_name_ar')}/></label>
            <label className="px-field">{t('Country', 'الدولة')}
              {qaOnly ? (
                <input readOnly value={t('Qatar', 'قطر')}/>
              ) : (
                <select value={form.country} onChange={set('country')}>
                  <option value="QA">{t('Qatar', 'قطر')}</option>
                  <option value="AE">{t('UAE', 'الإمارات')}</option>
                  <option value="SA">{t('Saudi Arabia', 'السعودية')}</option>
                </select>
              )}
            </label>
            <div className="px-form-actions">
              <button type="button" className="px-button" onClick={() => setStep('legal')}>{t('Back', 'رجوع')}</button>
              <button type="button" className="px-button px-button-dark" disabled={!form.organization_name.trim()} onClick={() => setStep('plan')}>{t('Continue', 'متابعة')}</button>
            </div>
          </>
        )}

        {step === 'plan' && (
          <>
            <h2>{t('Choose a plan', 'اختر باقة')}</h2>
            <p className="px-form-feedback">{t('Starter includes a trial. Upgrades apply after signup (manual billing in S1).', 'تتضمن باقة المبتدئ تجربة. الترقيات تُطبّق بعد التسجيل (فوترة يدوية في المرحلة الأولى).')}</p>
            <div className="px-field-grid">
              {PLANS.map(p => (
                <label key={p.id} className={`px-choice-card ${form.plan_code === p.id ? 'selected' : ''}`}>
                  <input type="radio" name="plan" value={p.id} checked={form.plan_code === p.id} onChange={set('plan_code')}/>
                  <strong>{ar ? p.ar : p.en}</strong>
                  <small>{ar ? p.hintAr : p.hintEn}</small>
                </label>
              ))}
            </div>
            <div className="px-form-actions">
              <button type="button" className="px-button" onClick={() => setStep('organization')}>{t('Back', 'رجوع')}</button>
              <button type="button" className="px-button px-button-dark" disabled={busy} onClick={submit}>{busy ? t('Creating…', 'جار الإنشاء…') : t('Create account', 'إنشاء الحساب')}</button>
            </div>
          </>
        )}

        <p className="px-form-feedback">{t('Already have an account? ', 'لديك حساب؟ ')}<Link href="/sign-in">{t('Sign in', 'سجّل الدخول')}</Link></p>
      </div>
    </Shell>
  );
}