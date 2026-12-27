'use client';
/** One way in: mobile or email, a code, and for new people a name. Used by /sign-in, /register and the
 * pop-up that appears when a visitor saves a home (AQP-UJ-001 B1–B6, REG-01–09, REG-21). */
import {ConsentBoxes, consentPayload, noConsents} from './consent-boxes';
import {OTPInput, REGEXP_ONLY_DIGITS} from 'input-otp';
import {ArrowLeft, ArrowRight, BriefcaseBusiness, Building2, Check, Copy, HardHat, House, KeyRound, Landmark, LoaderCircle, MessageCircle, Search} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useCallback, useEffect, useId, useRef, useState} from 'react';
import {FrappeError} from '@/lib/frappe/client';
import {frappeApi, type AccountType, type AuthOptions, type AuthStep, type CodeSent} from '@/lib/frappe-repository';
import {displayMobile, formatIdentifier, looksLikeMobile, readIdentifier, westernDigits} from '@/lib/identifier';
import {refreshSession} from '@/lib/session-store';

type Step = {name: 'identify'} | {name: 'code'; sent: CodeSent} | Exclude<AuthStep, {status: 'signed-in'}> & {name: 'server'} | {name: 'recovery'; codes: string[]; home: string};
type Done = {home: string; isNew: boolean};
export type AuthFlowProps = {
  /** What the visitor was doing, when the entry point already tells us. Skips the question for new people. */
  accountType?: AccountType;
  /** The visitor wants to advertise; only the kind of advertiser is still open. */
  advertising?: boolean;
  initialIdentifier?: string;
  ticket?: string | null;
  notice?: string;
  next?: string;
  title?: string;
  intro?: string;
  headingId?: string;
  /** Called just before the visitor goes to Google or Apple: the page is about to be left. */
  onLeave?: () => void;
  onDone: (result: Done) => void;
};

export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const ADVERTISER_TYPES: {id: AccountType; label: [string, string]; hint: [string, string]; icon: typeof House}[] = [
  {id: 'landlord', label: ['Property owner', 'مالك عقار'], hint: ['I list my own property', 'أعلن عن عقاري بنفسي'], icon: House},
  {id: 'agency', label: ['Agency', 'وكالة عقارية'], hint: ['A licensed real-estate office', 'مكتب عقاري مرخّص'], icon: Building2},
  {id: 'broker', label: ['Freelancer', 'مستقل'], hint: ['I work on my own as a broker', 'أعمل وسيطًا بشكل مستقل'], icon: BriefcaseBusiness},
  {id: 'developer', label: ['Developer', 'مطوّر عقاري'], hint: ['We build and sell projects', 'نبني المشاريع ونبيعها'], icon: HardHat},
  {id: 'property-manager', label: ['Property manager', 'مدير عقارات'], hint: ['We manage homes for owners', 'ندير العقارات للملّاك'], icon: Landmark},
];

export function AuthFlow({accountType, advertising, initialIdentifier = '', ticket, notice, next = '', title, intro, headingId, onLeave, onDone}: AuthFlowProps) {
  const locale = useLocale();
  const ar = locale === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [step, setStep] = useState<Step>({name: 'identify'});
  const [identifier, setIdentifier] = useState(formatIdentifier(initialIdentifier));
  const [withPassword, setWithPassword] = useState(false);
  const [busy, setBusy] = useState(Boolean(ticket));
  const [error, setError] = useState(notice ?? '');
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  useEffect(() => {frappeApi.authOptions().then(setOptions, () => setOptions(null));}, []);

  const finish = useCallback(async (home: string, isNew: boolean) => {
    await refreshSession();
    onDone({home, isNew});
  }, [onDone]);

  const go = useCallback((answer: AuthStep) => {
    setError('');
    if (answer.status !== 'signed-in') {setStep({name: 'server', ...answer}); return false;}
    if (answer.recoveryCodes) {setStep({name: 'recovery', codes: answer.recoveryCodes, home: answer.home}); return false;}
    void finish(answer.home, Boolean(answer.isNew));
    return true;
  }, [finish]);

  /** Busy stays on after a sign-in, because the page is about to change. */
  const run = useCallback(async (task: () => Promise<boolean | void>) => {
    setBusy(true); setError('');
    let leaving: boolean | void = false;
    try {leaving = await task();} catch (e) {
      setError(errorText(e));
      if (e instanceof FrappeError && e.code === 'unauthenticated' && /start again|ابدأ/i.test(e.message)) setStep({name: 'identify'});
    }
    if (!leaving) setBusy(false);
  }, []);

  useEffect(() => {
    if (!ticket) return;
    let current = true;
    frappeApi.authResume(ticket).then(answer => {if (current) {go(answer); setBusy(false);}}, e => {if (current) {setError(errorText(e)); setBusy(false);}});
    return () => {current = false;};
  }, [ticket, go]);

  // Each step announces itself: focus moves to its heading unless a field took it already.
  const stepKey = step.name === 'server' ? step.status : step.name;
  useEffect(() => {
    if (firstStep.current) {firstStep.current = false; return;}
    if (!heading.current?.closest('.auth-flow')?.contains(document.activeElement) || document.activeElement?.tagName === 'BUTTON') heading.current?.focus();
  }, [stepKey]);

  const sendCode = (value: string) => run(async () => {setStep({name: 'code', sent: await frappeApi.authStart(value)});});
  const back = () => {setStep({name: 'identify'}); setError('');};
  const head = (text: string, sub?: React.ReactNode) => <header className="auth-head"><h1 ref={heading} id={headingId} tabIndex={-1}>{text}</h1>{sub && <p>{sub}</p>}</header>;
  const alert = error && <p role="alert" className="auth-alert">{error}</p>;

  let content: React.ReactNode;
  if (step.name === 'identify') {
    content = <>
      {head(title ?? t('Welcome to AqarPro', 'مرحبًا بك في عقار برو'), intro ?? t('Use your mobile or email to sign in or create an account.', 'استخدم جوالك أو بريدك لتسجيل الدخول أو إنشاء حساب.'))}
      <Identify {...{identifier, setIdentifier, withPassword, setWithPassword, busy, options, next, onLeave}} joiningAs={accountType ?? (advertising ? 'advertise' : '')} alert={alert} setError={setError} onCode={sendCode}
        onPassword={(value, password) => run(async () => go(await frappeApi.authPassword(value, password)))}/>
    </>;
  } else if (step.name === 'code') {
    content = <>
      {head(t('Enter your code', 'أدخل الرمز'), <>{t('We sent it to ', 'أرسلناه إلى ')}<bdi dir="ltr">{step.sent.channel === 'mobile' ? displayMobile(step.sent.identifier) : step.sent.identifier}</bdi> <button type="button" className="auth-link" onClick={back}>{t('Change', 'تغيير')}</button></>)}
      <CodeEntry busy={busy} alert={alert} testCode={options?.testCode} resendIn={step.sent.resendIn}
        onCode={code => run(async () => go(await frappeApi.authVerify(step.sent.identifier, code)))}
        onResend={() => run(async () => {setStep({name: 'code', sent: await frappeApi.authStart(step.sent.identifier)});})}/>
    </>;
  } else if (step.name === 'recovery') {
    content = <RecoveryCodes head={head} codes={step.codes} onDone={() => run(async () => {await finish(step.home, false); return true;})}/>;
  } else if (step.status === 'new') {
    content = <NewPerson {...{head, alert, busy, accountType, advertising}} step={step} onSubmit={args => run(async () => go(await frappeApi.authComplete({...args, ticket: step.ticket, locale, source_page: window.location.pathname})))} onBack={back}/>;
  } else {
    const enrol = step.status === 'enrol-second-step';
    content = <>
      {head(enrol ? t('Protect this account', 'احمِ هذا الحساب') : t('One more step', 'خطوة أخيرة'), enrol ? t('Staff accounts need an authenticator app. Scan this, then enter the code it shows.', 'تحتاج حسابات الموظفين إلى تطبيق مصادقة. امسح الرمز ثم أدخل الرقم الظاهر.') : t('Enter the code from your authenticator app.', 'أدخل الرمز من تطبيق المصادقة.'))}
      {step.status === 'enrol-second-step' && <QrCode setup={step}/>}
      <SecondStep busy={busy} alert={alert} allowRecovery={!enrol} onCode={code => run(async () => go(await frappeApi.authSecondStep(step.ticket, code)))}/>
      <button type="button" className="auth-link auth-center" onClick={back}>{t('Use a different account', 'استخدم حسابًا آخر')}</button>
    </>;
  }
  return <div className="auth-flow" aria-busy={busy} data-step={stepKey}><div className="auth-step" key={stepKey}>{content}</div></div>;
}

function Submit({busy, children}: {busy: boolean; children: React.ReactNode}) {
  return <button className="auth-submit" disabled={busy}>{busy ? <LoaderCircle className="auth-spin" size={18} aria-hidden="true"/> : null}<span>{children}</span>{!busy && <ArrowRight className="auth-arrow" size={18} aria-hidden="true"/>}</button>;
}

function Identify({identifier, setIdentifier, withPassword, setWithPassword, busy, options, next, joiningAs, onLeave, alert, setError, onCode, onPassword}: {
  identifier: string; setIdentifier: (v: string) => void; withPassword: boolean; setWithPassword: (v: boolean) => void; busy: boolean; options: AuthOptions | null; next: string; joiningAs: string; onLeave?: () => void; alert: React.ReactNode;
  setError: (e: string) => void; onCode: (v: string) => void; onPassword: (v: string, p: string) => void;
}) {
  const locale = useLocale();
  const ar = locale === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [password, setPassword] = useState('');
  const mobile = looksLikeMobile(identifier);
  const local = mobile && !identifier.trim().startsWith('+') && !identifier.trim().startsWith('00');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = readIdentifier(identifier);
    if (!value) {setError(mobile ? t('Check the number. Qatar numbers have 8 digits; add + and the country code for others.', 'تحقق من الرقم. أرقام قطر 8 خانات؛ أضف + ورمز الدولة لغيرها.') : t('Enter a mobile number or an email address.', 'أدخل رقم جوال أو بريدًا إلكترونيًا.')); return;}
    if (withPassword) onPassword(value, password); else onCode(value);
  };
  return <>
    <form onSubmit={submit} noValidate className="auth-form">
      <label className="auth-field">{t('Mobile number or email', 'رقم الجوال أو البريد الإلكتروني')}
        <span className="auth-input" data-prefix={local || undefined}>
          {local && <span className="auth-prefix" aria-hidden="true">+974</span>}
          <input name="username" dir="ltr" autoFocus autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={140} value={identifier}
            placeholder="5512 3456" onChange={e => setIdentifier(formatIdentifier(e.target.value))}/>
        </span>
      </label>
      {withPassword && <label className="auth-field">{t('Password', 'كلمة المرور')}<span className="auth-input"><input name="password" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)}/></span></label>}
      {alert}
      <Submit busy={busy}>{withPassword ? t('Sign in', 'دخول') : t('Continue', 'متابعة')}</Submit>
      <button type="button" className="auth-link auth-center" onClick={() => {setWithPassword(!withPassword); setError('');}}>{withPassword ? t('Forgot it? Get a code instead', 'نسيتها؟ احصل على رمز بدلًا منها') : t('Use a password instead', 'استخدم كلمة المرور')}</button>
    </form>
    {options && (options.providers.length > 0 || options.whatsapp) && <div className="auth-others">
      <p className="auth-or"><span>{t('or', 'أو')}</span></p>
      {options.providers.map(p => <a key={p} className="auth-other" href={frappeApi.socialUrl(p, next, locale, joiningAs)} onClick={onLeave}>{p === 'google' ? <GoogleMark/> : <AppleMark/>}{p === 'google' ? t('Continue with Google', 'المتابعة عبر Google') : t('Continue with Apple', 'المتابعة عبر Apple')}</a>)}
      {options.whatsapp && <a className="auth-other" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${options.whatsapp}?text=${encodeURIComponent(t('login', 'دخول'))}`}><MessageCircle size={19} aria-hidden="true" className="auth-wa"/>{t('Get a sign-in link on WhatsApp', 'احصل على رابط دخول عبر واتساب')}</a>}
    </div>}
  </>;
}

export function CodeEntry({busy, alert, testCode, resendIn, onCode, onResend}: {busy: boolean; alert: React.ReactNode; testCode?: string | null; resendIn: number; onCode: (code: string) => void; onResend: () => void}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(resendIn);
  const label = useId();
  useEffect(() => {
    const timer = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, []);
  const [lastAlert, setLastAlert] = useState(alert);
  if (alert !== lastAlert) {setLastAlert(alert); if (alert) setCode('');}
  return <form className="auth-form" onSubmit={e => {e.preventDefault(); if (code.length === 6) onCode(code);}}>
    <span id={label} className="sr-only">{t('6-digit code', 'رمز من 6 أرقام')}</span>
    <OTPInput aria-labelledby={label} autoFocus maxLength={6} value={code} onChange={setCode} onComplete={onCode} pattern={REGEXP_ONLY_DIGITS} inputMode="numeric" autoComplete="one-time-code" disabled={busy}
      pasteTransformer={text => westernDigits(text).replace(/\D/g, '')} containerClassName="auth-code" render={({slots}) => slots.map((slot, i) => <span key={i} className="auth-slot" data-active={slot.isActive || undefined} data-filled={slot.char !== null || undefined}>{slot.char ?? (slot.hasFakeCaret ? <i/> : '')}</span>)}/>
    {testCode && <p className="auth-test">{t('Test mode: nothing was sent. Use ', 'وضع الاختبار: لم يُرسل شيء. استخدم ')}<button type="button" className="auth-link" onClick={() => {setCode(testCode); onCode(testCode);}}>{testCode}</button></p>}
    {alert}
    <Submit busy={busy}>{t('Continue', 'متابعة')}</Submit>
    <p className="auth-note auth-center">{left > 0 ? t(`New code in ${left} s`, `رمز جديد بعد ${left} ث`) : <button type="button" className="auth-link" disabled={busy} onClick={() => {setLeft(resendIn); setCode(''); onResend();}}>{t('Send a new code', 'أرسل رمزًا جديدًا')}</button>}</p>
  </form>;
}

type CompleteArgs = {full_name: string; account_type: AccountType; organization_name?: string; consents: Record<string, boolean>};
function NewPerson({head, alert, busy, accountType, advertising, step, onSubmit, onBack}: {head: (t: string, s?: React.ReactNode) => React.ReactNode; alert: React.ReactNode; busy: boolean; accountType?: AccountType; advertising?: boolean; step: Extract<AuthStep, {status: 'new'}>; onSubmit: (a: CompleteArgs) => void; onBack: () => void}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [name, setName] = useState(step.fullName);
  const [advertise, setAdvertise] = useState<boolean | null>(accountType ? accountType !== 'seeker' : advertising ? true : null);
  const [kind, setKind] = useState<AccountType | null>(accountType && accountType !== 'seeker' ? accountType : null);
  const [company, setCompany] = useState('');
  const [consents, setConsents] = useState(noConsents);
  const [missing, setMissing] = useState('');
  const needsCompany = advertise === true && kind !== null && kind !== 'landlord';
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const gap = name.trim().length < 2 ? t('Enter your name.', 'أدخل اسمك.')
      : advertise === null ? t('Choose what brings you here.', 'اختر سبب زيارتك.')
      : advertise && !kind ? t('Choose how you advertise.', 'اختر صفتك كمعلن.')
      : needsCompany && company.trim().length < 2 ? t('Enter your company name.', 'أدخل اسم شركتك.')
      : !consents.terms ? t('Accept the Terms and Privacy policy to continue.', 'وافق على الشروط وسياسة الخصوصية للمتابعة.') : '';
    setMissing(gap);
    if (!gap) onSubmit({full_name: name.trim(), account_type: advertise ? kind! : 'seeker', organization_name: needsCompany ? company.trim() : undefined,
      consents: consentPayload(consents)});
  };
  return <>
    {head(t('Nice to meet you', 'تشرّفنا بك'), t('One short step and your account is ready.', 'خطوة قصيرة ويصبح حسابك جاهزًا.'))}
    <form className="auth-form" onSubmit={submit} noValidate>
      {step.invites.length > 0 && <p className="auth-test">{t(`${step.invites[0].organizationName} invited you. Open the link in that email to join their team.`, `دعتك ${step.invites[0].organizationName}. افتح الرابط في رسالة الدعوة للانضمام إلى فريقها.`)}</p>}
      <label className="auth-field">{t('Your name', 'اسمك')}<span className="auth-input"><input autoFocus autoComplete="name" maxLength={140} value={name} onChange={e => setName(e.target.value)} dir="auto"/></span></label>
      {accountType === undefined && !advertising && <fieldset className="auth-choices"><legend>{t('What brings you here?', 'ما الذي تبحث عنه؟')}</legend>
        <label className="auth-choice"><input type="radio" name="purpose" checked={advertise === false} onChange={() => setAdvertise(false)}/><Search size={20} aria-hidden="true"/><span><b>{t('Find a property', 'أبحث عن عقار')}</b><small>{t('Save homes and follow enquiries', 'احفظ العقارات وتابع استفساراتك')}</small></span></label>
        <label className="auth-choice"><input type="radio" name="purpose" checked={advertise === true} onChange={() => setAdvertise(true)}/><Building2 size={20} aria-hidden="true"/><span><b>{t('Advertise', 'أعلن عن عقار')}</b><small>{t('List property for rent or sale', 'اعرض عقارًا للإيجار أو البيع')}</small></span></label>
      </fieldset>}
      {advertise && (accountType === undefined) && <AdvertiserType value={kind} onChange={setKind}/>}
      {needsCompany && <label className="auth-field">{t('Company name', 'اسم الشركة')}<span className="auth-input"><input autoComplete="organization" maxLength={140} value={company} onChange={e => setCompany(e.target.value)} dir="auto"/></span></label>}
      <ConsentBoxes value={consents} onChange={setConsents}/>
      {missing ? <p role="alert" className="auth-alert">{missing}</p> : alert}
      <Submit busy={busy}>{t('Create my account', 'أنشئ حسابي')}</Submit>
      <button type="button" className="auth-link auth-center" onClick={onBack}><ArrowLeft size={15} className="auth-arrow" aria-hidden="true"/> {t('Use a different number or email', 'استخدم رقمًا أو بريدًا آخر')}</button>
    </form>
  </>;
}

export function AdvertiserType({value, onChange}: {value: AccountType | null; onChange: (v: AccountType) => void}) {
  const ar = useLocale() === 'ar';
  return <fieldset className="auth-choices"><legend>{ar ? 'كيف تعلن؟' : 'How do you advertise?'}</legend>
    {ADVERTISER_TYPES.map(({id, label, hint, icon: Icon}) => <label key={id} className="auth-choice"><input type="radio" name="advertiser" checked={value === id} onChange={() => onChange(id)}/><Icon size={20} aria-hidden="true"/><span><b>{label[ar ? 1 : 0]}</b><small>{hint[ar ? 1 : 0]}</small></span></label>)}
  </fieldset>;
}

function SecondStep({busy, alert, allowRecovery, onCode}: {busy: boolean; alert: React.ReactNode; allowRecovery: boolean; onCode: (code: string) => void}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [code, setCode] = useState('');
  return <form className="auth-form" onSubmit={e => {e.preventDefault(); if (code.trim()) onCode(code.trim());}}>
    <label className="auth-field">{t('Code', 'الرمز')}<span className="auth-input"><input className="auth-mono" dir="ltr" autoFocus autoComplete="one-time-code" maxLength={12} value={code} onChange={e => setCode(westernDigits(e.target.value))}/></span></label>
    {allowRecovery && <p className="auth-note"><KeyRound size={14} aria-hidden="true"/> {t('Lost your phone? Enter one of your recovery codes.', 'فقدت هاتفك؟ أدخل أحد رموز الاسترداد.')}</p>}
    {alert}
    <Submit busy={busy}>{t('Continue', 'متابعة')}</Submit>
  </form>;
}

export function QrCode({setup}: {setup: {qr: string; secret: string}}) {
  const ar = useLocale() === 'ar';
  return <div className="auth-qr">
    {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG made for this person, nothing to optimise */}
    <img src={`data:image/svg+xml;base64,${setup.qr}`} alt={ar ? 'رمز QR لتطبيق المصادقة' : 'QR code for your authenticator app'} width={168} height={168}/>
    <p className="auth-note">{ar ? 'أو أدخل هذا المفتاح يدويًا:' : 'Or type this key:'}<br/><code dir="ltr">{setup.secret.match(/.{1,4}/g)?.join(' ')}</code></p>
  </div>;
}

export function RecoveryCodes({head, codes, onDone}: {head: (t: string, s?: React.ReactNode) => React.ReactNode; codes: string[]; onDone: () => void}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [copied, setCopied] = useState(false);
  return <>
    {head(t('Keep these recovery codes', 'احتفظ برموز الاسترداد'), t('Each one signs you in once if you lose your phone. They are shown only now.', 'كل رمز يدخلك مرة واحدة إذا فقدت هاتفك. تظهر الآن فقط.'))}
    <ul className="auth-recovery" dir="ltr">{codes.map(c => <li key={c}>{c}</li>)}</ul>
    <button type="button" className="auth-other" onClick={() => navigator.clipboard.writeText(codes.join('\n')).then(() => setCopied(true), () => setCopied(false))}>{copied ? <Check size={18} aria-hidden="true"/> : <Copy size={18} aria-hidden="true"/>}<span role="status">{copied ? t('Copied', 'تم النسخ') : t('Copy all', 'نسخ الكل')}</span></button>
    <button type="button" className="auth-submit" onClick={onDone}>{t('I saved them', 'حفظتها')}</button>
  </>;
}

const GoogleMark = () => <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.2v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4.1-3.1Z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8L20 3.2A12 12 0 0 0 1.2 6.6l4.1 3.1C6.2 6.9 8.9 4.8 12 4.8Z"/></svg>;
const AppleMark = () => <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.7 12.7c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.3.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8 2.3-1.2 3.1-2.5c1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.8-4.2ZM14.2 5.1c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.7-1.3 2-1.1 3.1 1.1.1 2.3-.6 3.1-1.5Z"/></svg>;
