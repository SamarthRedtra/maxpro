'use client';
/** A person's own page: sign-in details, security, what we may send, saved homes and enquiries. */
import {Building2, Check, ChevronRight, HardHat, Heart, LogOut, Mail, MessageSquare, ShieldCheck, Smartphone} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useCallback, useEffect, useRef, useState} from 'react';
import {Link} from '@/i18n/navigation';
import {FrappeError} from '@/lib/frappe/client';
import {frappeApi, type Account, type AccountType, type CodeSent, type TwoFactorSetup} from '@/lib/frappe-repository';
import {displayMobile, formatIdentifier, readIdentifier} from '@/lib/identifier';
import {refreshSession, toggleFavourite} from '@/lib/session-store';
import {AdvertiserType, CodeEntry, QrCode, RecoveryCodes, errorText} from './auth-flow';
import dynamic from 'next/dynamic';

const AccountAssistant = dynamic(() => import('@/components/assistant/account-assistant').then(m => m.AccountAssistant), {ssr: false});

export function AccountPage() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [account, setAccount] = useState<Account | null>(null);
  const [problem, setProblem] = useState('');
  // Signing out ends the session while a reload of this page may still be on its way; its refusal must not win over going home.
  const leaving = useRef(false);
  const load = useCallback(async () => {
    try {
      await refreshSession();
      setAccount(await frappeApi.account());
    } catch (e) {
      if (leaving.current) return;
      if (e instanceof FrappeError && (e.code === 'unauthenticated' || e.code === 'forbidden')) window.location.assign(`/${locale}/sign-in?next=/${locale}/account`);
      else setProblem(errorText(e));
    }
  }, [locale]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first read of server data; state is set after it answers
  useEffect(() => {void load();}, [load]);

  if (problem) return <main id="main-content" className="container acc-page"><p role="alert" className="auth-alert">{problem}</p></main>;
  if (!account) return <main id="main-content" className="container acc-page"><p role="status">{t('Loading your account…', 'جارٍ تحميل حسابك…')}</p></main>;
  const homes = account.saved.filter(s => s.kind === 'favourite');
  return <main id="main-content" className="container acc-page">
    <header className="acc-head"><div><h1 dir="auto">{account.fullName}</h1><p><bdi dir="ltr">{account.mobile ? displayMobile(account.mobile) : account.email}</bdi></p></div>
      <button type="button" className="auth-other acc-fit" onClick={async () => {leaving.current = true; try {await frappeApi.logout();} finally {window.location.assign(`/${locale}`);}}}><LogOut size={17} aria-hidden="true"/>{t('Sign out', 'خروج')}</button></header>
    {account.advertiser
      ? <Link href="/workspace" className="acc-banner"><Building2 size={22} aria-hidden="true"/><span><b>{t('Open your workspace', 'افتح مساحة عملك')}</b><small>{t('Properties, enquiries and publishing', 'العقارات والاستفسارات والنشر')}</small></span><ChevronRight className="auth-arrow" size={20} aria-hidden="true"/></Link>
      : <Advertise/>}
    {account.canBecomeDeveloper && <Link href="/workspace/organization#developer" className="acc-banner acc-banner-quiet"><HardHat size={22} aria-hidden="true"/><span><b>{t('Switch to a developer account', 'التحويل إلى حساب مطوّر')}</b><small>{t('Add your projects and sell their units', 'أضف مشاريعك وبِع وحداتها')}</small></span><ChevronRight className="auth-arrow" size={20} aria-hidden="true"/></Link>}
    <div className="acc-grid">
      <section className="acc-card" id="saved"><h2><Heart size={18} aria-hidden="true"/>{t('Saved homes', 'العقارات المحفوظة')}</h2>
        {homes.length ? <ul className="acc-list">{homes.map(s => <li key={s.id}><Link href={`/properties/${encodeURIComponent(s.reference)}`} dir="auto">{s.title || s.reference}</Link><button type="button" className="auth-link" onClick={async () => {await toggleFavourite(s.reference, s.title, false).catch(() => undefined); void load();}}>{t('Remove', 'إزالة')}</button></li>)}</ul>
          : <p className="acc-empty">{t('Tap the heart on a home to keep it here.', 'اضغط على القلب في أي عقار ليُحفظ هنا.')} <Link href="/properties">{t('Browse homes', 'تصفح العقارات')}</Link></p>}
      </section>
      <section className="acc-card" id="enquiries"><h2><MessageSquare size={18} aria-hidden="true"/>{t('Your enquiries', 'استفساراتك')}</h2>
        {account.enquiries.length ? <ul className="acc-list">{account.enquiries.map(e => <li key={e.id}><span dir="auto"><b>{e.title ?? t('General enquiry', 'استفسار عام')}</b><small>{e.agency} · {new Date(e.at.replace(' ', 'T')).toLocaleDateString(ar ? 'ar-QA' : 'en-GB', {day: 'numeric', month: 'short', year: 'numeric'})}</small></span></li>)}</ul>
          : <p className="acc-empty">{t('Enquiries you send appear here, including earlier ones from this number or email.', 'تظهر هنا استفساراتك، ومنها السابقة من هذا الرقم أو البريد.')}</p>}
      </section>
      <section className="acc-card" id="contacts"><h2><Smartphone size={18} aria-hidden="true"/>{t('Sign-in details', 'بيانات الدخول')}</h2>
        <Contact kind="mobile" value={account.mobile} verified={Boolean(account.mobile)} onChanged={load}/>
        <Contact kind="email" value={account.email} verified={account.emailVerified} onChanged={load}/>
        <Password account={account} onChanged={load}/>
      </section>
      <div className="acc-stack"><section className="acc-card" id="security"><h2><ShieldCheck size={18} aria-hidden="true"/>{t('Security', 'الأمان')}</h2>
        <TwoStep on={account.twoFactor} onChanged={load}/>
        <OtherDevices/>
      </section>
      <Choices account={account}/></div>
    </div>
    <AccountAssistant organization={account.organization ?? null}/>
  </main>;
}

function Row({title, value, children}: {title: string; value: React.ReactNode; children?: React.ReactNode}) {
  return <div className="acc-row"><div><b>{title}</b><span>{value}</span></div>{children}</div>;
}

function Contact({kind, value, verified, onChanged}: {kind: 'mobile' | 'email'; value: string | null; verified: boolean; onChanged: () => Promise<void>}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [sent, setSent] = useState<CodeSent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (task: () => Promise<void>) => {setBusy(true); setError(''); try {await task();} catch (e) {setError(errorText(e));} setBusy(false);};
  const send = (to: string) => run(async () => setSent(await frappeApi.addContact(to)));
  const alert = error && <p role="alert" className="auth-alert">{error}</p>;
  const name = kind === 'mobile' ? t('Mobile', 'الجوال') : t('Email', 'البريد الإلكتروني');
  return <div className="acc-item">
    <Row title={name} value={value ? <><bdi dir="ltr">{kind === 'mobile' ? displayMobile(value) : value}</bdi>{verified && <em className="acc-ok"><Check size={13} aria-hidden="true"/>{t('Confirmed', 'مؤكّد')}</em>}</> : t('Not added yet', 'لم يُضف بعد')}>
      <button type="button" className="auth-link" aria-expanded={open} aria-label={`${open ? t('Cancel', 'إلغاء') : value && !verified ? t('Confirm', 'تأكيد') : value ? t('Change', 'تغيير') : t('Add', 'إضافة')} ${name}`} onClick={() => {setOpen(!open); setSent(null); setError(''); setText(value && !verified ? value : '');}}>{open ? t('Cancel', 'إلغاء') : value && !verified ? t('Confirm', 'تأكيد') : value ? t('Change', 'تغيير') : t('Add', 'إضافة')}</button>
    </Row>
    {open && (sent ? <div className="acc-edit"><p className="auth-note">{t('Enter the code we sent to ', 'أدخل الرمز المرسل إلى ')}<bdi dir="ltr">{sent.identifier}</bdi></p>
      <CodeEntry busy={busy} alert={alert} resendIn={sent.resendIn} onResend={() => send(sent.identifier)} onCode={code => run(async () => {await frappeApi.confirmContact(sent.identifier, code); setOpen(false); setSent(null); await onChanged();})}/></div>
      : <form className="acc-edit auth-form" noValidate onSubmit={e => {e.preventDefault(); const to = readIdentifier(text); if (!to || to.includes('@') !== (kind === 'email')) setError(kind === 'email' ? t('Enter a valid email address.', 'أدخل بريدًا صحيحًا.') : t('Enter a valid mobile number.', 'أدخل رقم جوال صحيحًا.')); else void send(to);}}>
        <label className="auth-field">{kind === 'email' ? t('New email', 'البريد الجديد') : t('New mobile number', 'رقم الجوال الجديد')}<span className="auth-input"><input autoFocus dir="ltr" type={kind === 'email' ? 'email' : 'tel'} autoComplete={kind === 'email' ? 'email' : 'tel'} value={text} onChange={e => setText(kind === 'email' ? e.target.value : formatIdentifier(e.target.value))}/></span></label>
        {alert}<button className="auth-submit" disabled={busy}>{t('Send code', 'أرسل الرمز')}</button></form>)}
  </div>;
}

function Password({account, onChanged}: {account: Account; onChanged: () => Promise<void>}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  return <div className="acc-item">
    <Row title={t('Password', 'كلمة المرور')} value={message || (account.hasPassword ? t('Set', 'مُعيّنة') : t('None. You sign in with a code.', 'لا توجد. تدخل برمز.'))}>
      <button type="button" className="auth-link" aria-expanded={open} onClick={() => {setOpen(!open); setError(''); setMessage('');}}>{open ? t('Cancel', 'إلغاء') : account.hasPassword ? t('Change password', 'تغيير كلمة المرور') : t('Add password', 'إضافة كلمة مرور')}</button>
    </Row>
    {open && <form className="acc-edit auth-form" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError('');
      try {await frappeApi.setPassword(password, current); setMessage(t('Saved. Other devices were signed out.', 'تم الحفظ. سُجّل الخروج من الأجهزة الأخرى.')); setOpen(false); setPassword(''); setCurrent(''); await onChanged();} catch (err) {setError(errorText(err));}
      setBusy(false);
    }}>
      {!account.canSetPassword && <label className="auth-field">{t('Current password', 'كلمة المرور الحالية')}<span className="auth-input"><input type="password" dir="ltr" required autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)}/></span></label>}
      <label className="auth-field">{t('New password (10 characters or more)', 'كلمة مرور جديدة (10 أحرف أو أكثر)')}<span className="auth-input"><input type="password" dir="ltr" required minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></span></label>
      {error && <p role="alert" className="auth-alert">{error}</p>}
      <button className="auth-submit" disabled={busy}>{t('Save password', 'حفظ كلمة المرور')}</button>
    </form>}
  </div>;
}

function TwoStep({on, onChanged}: {on: boolean; onChanged: () => Promise<void>}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (task: () => Promise<void>) => {setBusy(true); setError(''); try {await task();} catch (e) {setError(errorText(e));} setBusy(false);};
  if (codes) return <div className="acc-edit auth-form"><RecoveryCodes codes={codes} head={(title, sub) => <><b>{title}</b><p className="auth-note">{sub}</p></>} onDone={() => {setCodes(null); setSetup(null); void onChanged();}}/></div>;
  const open = setup !== null || turningOff;
  return <div className="acc-item">
    <Row title={t('Two-step sign-in', 'الدخول بخطوتين')} value={on ? t('On. An app code is needed to sign in.', 'مفعّل. يلزم رمز من التطبيق للدخول.') : t('Off. Add a code from an app for extra safety.', 'غير مفعّل. أضف رمزًا من تطبيق لمزيد من الأمان.')}>
      <button type="button" className="auth-link" disabled={busy} aria-expanded={open} onClick={() => {setCode(''); setError(''); if (open) {setSetup(null); setTurningOff(false);} else if (on) setTurningOff(true); else void run(async () => setSetup(await frappeApi.beginTwoFactor()));}}>{open ? t('Cancel', 'إلغاء') : on ? t('Turn off', 'إيقاف') : t('Turn on', 'تفعيل')}</button>
    </Row>
    {open && <form className="acc-edit auth-form" onSubmit={e => {e.preventDefault(); void run(async () => {
      if (setup) setCodes((await frappeApi.confirmTwoFactor(code)).recoveryCodes);
      else {await frappeApi.turnOffTwoFactor(code); setTurningOff(false); await onChanged();}
    });}}>
      {setup && <><p className="auth-note">{t('Scan this with Google Authenticator, Microsoft Authenticator or a similar app.', 'امسحه بتطبيق Google Authenticator أو Microsoft Authenticator أو ما يشبههما.')}</p><QrCode setup={setup}/></>}
      <label className="auth-field">{t('Code from the app', 'الرمز من التطبيق')}<span className="auth-input"><input className="auth-mono" dir="ltr" autoFocus inputMode={setup ? 'numeric' : 'text'} autoComplete="one-time-code" maxLength={12} required value={code} onChange={e => setCode(e.target.value)}/></span></label>
      {error && <p role="alert" className="auth-alert">{error}</p>}
      <button className="auth-submit" disabled={busy}>{setup ? t('Turn on', 'تفعيل') : t('Turn off', 'إيقاف')}</button>
    </form>}
    {!open && error && <p role="alert" className="auth-alert">{error}</p>}
  </div>;
}

function OtherDevices() {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [state, setState] = useState('');
  return <div className="acc-item"><Row title={t('Other devices', 'الأجهزة الأخرى')} value={<span role="status">{state || t('Sign out everywhere except here.', 'سجّل الخروج من كل الأجهزة عدا هذا.')}</span>}>
    <button type="button" className="auth-link" onClick={() => frappeApi.signOutOtherDevices().then(() => setState(t('Done. Only this device is signed in.', 'تم. هذا الجهاز فقط مسجّل الدخول.')), e => setState(errorText(e)))}>{t('Sign out others', 'خروج من البقية')}</button></Row></div>;
}

function Choices({account}: {account: Account}) {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [choices, setChoices] = useState(account.choices);
  const [error, setError] = useState('');
  const change = (key: keyof typeof choices) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const before = choices, value = e.target.checked;
    setChoices({...choices, [key]: value}); setError('');
    try {await frappeApi.setChoice(key, value, window.location.pathname);} catch (err) {setChoices(before); setError(errorText(err));}
  };
  return <section className="acc-card" id="messages"><h2><Mail size={18} aria-hidden="true"/>{t('What we may send you', 'ما يمكننا إرساله لك')}</h2>
    <label className="auth-check acc-switch"><input type="checkbox" role="switch" checked={choices.marketing} onChange={change('marketing')}/><span>{t('New homes and offers by email', 'عقارات وعروض جديدة بالبريد')}</span></label>
    <label className="auth-check acc-switch"><input type="checkbox" role="switch" checked={choices.whatsapp_contact} onChange={change('whatsapp_contact')}/><span>{t('Messages on WhatsApp', 'رسائل على واتساب')}<small>{t('Sending STOP to us there turns this off too.', 'إرسال "توقف" لنا هناك يوقفها أيضًا.')}</small></span></label>
    {error && <p role="alert" className="auth-alert">{error}</p>}
  </section>;
}

/** REG-08: the same account starts advertising. */
export function Advertise() {
  const locale = useLocale();
  const ar = locale === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AccountType | null>(null);
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!open) return <button type="button" className="acc-banner" onClick={() => setOpen(true)}><Building2 size={22} aria-hidden="true"/><span><b>{t('Have a property to rent or sell?', 'لديك عقار للإيجار أو البيع؟')}</b><small>{t('Advertise it with this same account', 'أعلن عنه بحسابك نفسه')}</small></span><ChevronRight className="auth-arrow" size={20} aria-hidden="true"/></button>;
  const needsCompany = kind !== null && kind !== 'landlord';
  return <form className="acc-card auth-form" onSubmit={async e => {
    e.preventDefault();
    if (!kind) {setError(t('Choose how you advertise.', 'اختر صفتك كمعلن.')); return;}
    setBusy(true); setError('');
    try {const {home} = await frappeApi.becomeAdvertiser({account_type: kind, organization_name: needsCompany ? company.trim() : undefined, source_page: window.location.pathname}); window.location.assign(`/${locale}${home}`);} catch (err) {setError(errorText(err)); setBusy(false);}
  }}>
    <AdvertiserType value={kind} onChange={setKind}/>
    {needsCompany && <label className="auth-field">{t('Company name', 'اسم الشركة')}<span className="auth-input"><input required minLength={2} maxLength={140} autoComplete="organization" dir="auto" value={company} onChange={e => setCompany(e.target.value)}/></span></label>}
    {error && <p role="alert" className="auth-alert">{error}</p>}
    <div className="acc-actions"><button className="auth-submit acc-fit" disabled={busy}>{t('Start advertising', 'ابدأ الإعلان')}</button><button type="button" className="auth-link" onClick={() => setOpen(false)}>{t('Cancel', 'إلغاء')}</button></div>
  </form>;
}
