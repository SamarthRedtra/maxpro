'use client';
/** Authentication screens for Frappe mode: sign-in, organization signup, invitation acceptance,
 * (full page loads after auth changes are deliberate: they reset the workspace store and cookie state)
 * and the workspace session bar that replaces the fictional persona switcher. */
import {useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {useSearchParams} from 'next/navigation';
import {LogOut} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {FrappeError, login} from '@/lib/frappe/client';
import {frappeApi, type InviteInfo, type SessionInfo} from '@/lib/frappe-repository';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {activeOrganizationId} from '@/lib/organization-engine';
import {WhatsAppChatLink} from '@/components/whatsapp-chat-link';

const useAr = () => useLocale() === 'ar';
const errorText = (e: unknown) => (e instanceof FrappeError || e instanceof Error ? e.message : String(e));

function safeNext(next: string | null, locale: string) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : `/${locale}/workspace`;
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

/** Email code first (members who joined on WhatsApp have no password); password stays one tap away. */
export function SignInForm() {
  const ar = useAr();
  const locale = useLocale();
  const params = useSearchParams();
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [email, setEmail] = useState(() => params.get('email') ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const show = (next: typeof step) => {setStep(next); setError('');};
  const action = step === 'email' ? (ar ? 'أرسل لي رمزاً' : 'Email me a code') : (ar ? 'دخول' : 'Sign in');
  const working = step === 'email' ? (ar ? 'جار الإرسال…' : 'Sending…') : (ar ? 'جار الدخول…' : 'Signing in…');
  return (
    <Shell title={ar ? 'تسجيل الدخول' : 'Sign in'} intro={ar ? 'نرسل إليك رمزاً عبر البريد الإلكتروني وتدخل مباشرة، دون كلمة مرور.' : 'We email you a code and you are in. No password needed.'}>
      <form className="px-info-form" onSubmit={async e => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
          if (step === 'email') {
            await frappeApi.requestLoginCode(email.trim());
            setCode(''); setStep('code'); setBusy(false);
            return;
          }
          if (step === 'code') await frappeApi.loginWithCode(email.trim(), code);
          else await login(email.trim(), password);
          window.location.href = safeNext(params.get('next'), locale);
        } catch (err) {setError(errorText(err)); setBusy(false);}
      }}>
        <h2>{ar ? 'تسجيل الدخول' : 'Sign in'}</h2>
        {step === 'code' ? <>
          <p className="px-form-feedback">{ar ? `تحقق من بريدك. إذا كان لدى ${email.trim()} حساب في AqarPro فقد أرسلنا إليه رمزاً من 6 أرقام.` : `Check your email. If ${email.trim()} has a AqarPro account, we sent it a 6-digit code.`}</p>
          <label className="px-field">{ar ? 'الرمز' : 'Code'}<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus value={code} onChange={e => setCode(e.target.value)}/></label>
          <p className="px-form-feedback">{ar ? 'أنشأت حسابك عبر واتساب؟ لا حاجة لرمز: أرسل كلمة login إلى مساعد عقار برو لتحصل على رابط دخول بنقرة واحدة.' : 'Signed up on WhatsApp? No code needed: send login to the AqarPro assistant for a one-tap sign-in link.'}</p>
          <WhatsAppChatLink className="px-button px-button-outline" label={['Get a sign-in link on WhatsApp', 'احصل على رابط دخول عبر واتساب']} message="login"/>
        </> : <label className="px-field">{ar ? 'البريد الإلكتروني' : 'Email'}<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)}/></label>}
        {step === 'password' && <label className="px-field">{ar ? 'كلمة المرور' : 'Password'}<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)}/></label>}
        {error && <p role="alert" className="px-form-feedback">{error}</p>}
        <button className="px-button px-button-dark" disabled={busy}>{busy ? working : action}</button>
        <button type="button" className="px-text-button" onClick={() => show(step === 'email' ? 'password' : 'email')}>
          {step === 'email' ? (ar ? 'استخدم كلمة المرور بدلاً من ذلك' : 'Use a password instead') : step === 'code' ? (ar ? 'لم يصلك الرمز؟ حاول مرة أخرى' : "Didn't get a code? Try again") : (ar ? 'أرسل لي رمزاً بدلاً من ذلك' : 'Email me a code instead')}
        </button>
        <p className="px-form-feedback">{ar ? 'ليس لديك حساب؟ ' : 'New to AqarPro? '}<Link href="/register">{ar ? 'أنشئ مؤسسة' : 'Create an organization'}</Link></p>
      </form>
    </Shell>
  );
}

export function SignUpForm() {
  const ar = useAr();
  const locale = useLocale();
  const [form, setForm] = useState({full_name: '', email: '', password: '', organization_name: '', organization_name_ar: '', organization_type: 'agency', country: 'QA'});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [exists, setExists] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({...form, [k]: e.target.value});
  return (
    <Shell title={ar ? 'إنشاء مؤسسة' : 'Create your organization'} intro={ar ? 'ينشئ التسجيل حسابك ومؤسستك وعضويتك كمالك وتجربة باقة المبتدئ. يمكنك دعوة الفريق لاحقاً.' : 'Signup creates your account, organization, owner membership and a Starter trial. You can invite your team afterwards.'}>
      <form className="px-info-form" onSubmit={async e => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
          await frappeApi.signup({...form, email: form.email.trim().toLowerCase()});
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets store/session after auth change
          window.location.href = `/${locale}/workspace`;
        } catch (err) {setExists(err instanceof FrappeError && err.code === 'conflict'); setError(errorText(err)); setBusy(false);}
      }}>
        <h2>{ar ? 'التسجيل' : 'Sign up'}</h2>
        <label className="px-field">{ar ? 'الاسم الكامل' : 'Full name'}<input required maxLength={140} autoComplete="name" value={form.full_name} onChange={set('full_name')}/></label>
        <label className="px-field">{ar ? 'البريد الإلكتروني' : 'Work email'}<input type="email" required autoComplete="email" value={form.email} onChange={set('email')}/></label>
        <label className="px-field">{ar ? 'كلمة المرور (10 أحرف على الأقل)' : 'Password (min. 10 characters)'}<input type="password" required minLength={10} autoComplete="new-password" value={form.password} onChange={set('password')}/></label>
        <label className="px-field">{ar ? 'اسم المؤسسة' : 'Organization name'}<input required maxLength={160} value={form.organization_name} onChange={set('organization_name')}/></label>
        <label className="px-field">{ar ? 'اسم المؤسسة بالعربية' : 'Organization name (Arabic)'}<input dir="rtl" maxLength={160} value={form.organization_name_ar} onChange={set('organization_name_ar')}/></label>
        <label className="px-field">{ar ? 'نوع المؤسسة' : 'Organization type'}<select value={form.organization_type} onChange={set('organization_type')}>
          <option value="agency">{ar ? 'وكالة عقارية' : 'Real estate agency'}</option>
          <option value="broker">{ar ? 'وسيط مستقل' : 'Independent broker'}</option>
          <option value="landlord">{ar ? 'مالك خاص' : 'Private landlord'}</option>
        </select></label>
        <label className="px-field">{ar ? 'الدولة' : 'Country'}<select value={form.country} onChange={set('country')}>
          <option value="QA">{ar ? 'قطر' : 'Qatar'}</option><option value="AE">{ar ? 'الإمارات' : 'UAE'}</option><option value="SA">{ar ? 'السعودية' : 'Saudi Arabia'}</option>
        </select></label>
        {exists ? <div role="alert" className="px-form-feedback">
          <p><strong>{ar ? 'لديك حساب في AqarPro بهذا البريد بالفعل.' : 'You already have an AqarPro account with this email.'}</strong> {ar ? 'سجّل الدخول برمز نرسله إلى بريدك؛ لا حاجة لحساب جديد.' : 'Sign in with a code we email you; no new account needed.'}</p>
          <Link className="px-button px-button-dark" href={`/sign-in?email=${encodeURIComponent(form.email.trim().toLowerCase())}`}>{ar ? 'تسجيل الدخول برمز' : 'Sign in with a code'}</Link>
        </div> : error && <p role="alert" className="px-form-feedback">{error}</p>}
        <button className="px-button px-button-dark" disabled={busy}>{busy ? (ar ? 'جار الإنشاء…' : 'Creating…') : (ar ? 'إنشاء المؤسسة' : 'Create organization')}</button>
        <p className="px-form-feedback">{ar ? 'لديك حساب؟ ' : 'Already have an account? '}<Link href="/sign-in">{ar ? 'سجّل الدخول' : 'Sign in'}</Link></p>
      </form>
    </Shell>
  );
}

export function InviteAccept({token}: {token: string}) {
  const ar = useAr();
  const locale = useLocale();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    frappeApi.getInvite(token).then(i => {setInvite(i); setFullName(i.fullName && i.fullName !== i.email ? i.fullName : '');}).catch(e => setError(errorText(e)));
  }, [token]);
  const needsSignIn = invite?.userExists && invite.signedInAs !== invite.email;
  return (
    <Shell title={ar ? 'قبول الدعوة' : 'Accept invitation'} intro={invite ? (ar ? `انضم إلى ${invite.organizationName} بدور ${invite.role}.` : `Join ${invite.organizationName} as ${invite.role}.`) : (ar ? 'جار التحقق من الدعوة…' : 'Checking your invitation…')}>
      <form className="px-info-form" onSubmit={async e => {
        e.preventDefault();
        setBusy(true); setError('');
        try {
          await frappeApi.acceptInvite(token, fullName, password);
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets store/session after auth change
          window.location.href = `/${locale}/workspace`;
        } catch (err) {setError(errorText(err)); setBusy(false);}
      }}>
        <h2>{invite?.email ?? '…'}</h2>
        {needsSignIn ? (
          <p className="px-form-feedback">{ar ? 'لديك حساب بالفعل. ' : 'You already have an account. '}<Link href={`/sign-in?next=${encodeURIComponent(`/${locale}/invite/${token}`)}`}>{ar ? 'سجّل الدخول للقبول' : 'Sign in to accept'}</Link></p>
        ) : invite && !invite.userExists ? (
          <>
            <label className="px-field">{ar ? 'الاسم الكامل' : 'Full name'}<input required maxLength={140} value={fullName} onChange={e => setFullName(e.target.value)}/></label>
            <label className="px-field">{ar ? 'كلمة المرور (10 أحرف على الأقل)' : 'Choose a password (min. 10 characters)'}<input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></label>
          </>
        ) : null}
        {error && <p role="alert" className="px-form-feedback">{error}</p>}
        {invite && !needsSignIn && <button className="px-button px-button-dark" disabled={busy}>{ar ? 'قبول والانضمام' : 'Accept and join'}</button>}
      </form>
    </Shell>
  );
}

/** Replaces the fictional persona switcher in Frappe mode. */
export function SessionBar() {
  const ar = useAr();
  const locale = useLocale();
  const {state, organizationCommand, hydrated} = useGeminiDemo();
  const [session, setSession] = useState<SessionInfo | null>(null);
  useEffect(() => {frappeApi.session().then(setSession).catch(() => setSession(null));}, []);
  const active = activeOrganizationId(state.organization);
  const roleLabel = state.organization.actor;
  return (
    <div className="oa-persona" role="region" aria-label={ar ? 'الجلسة والمؤسسة' : 'Session and organization'}>
      <span><b>{session?.user?.fullName ?? '…'}</b> · {roleLabel}{session?.user?.platformAdmin ? (ar ? ' · مشرف المنصة' : ' · platform admin') : ''}</span>
      {hydrated && state.organization.organizations.length > 1 && (
        <label className="px-field">{ar ? 'المؤسسة' : 'Organization'}
          <select value={active} onChange={e => organizationCommand({type: 'select', organizationId: e.target.value})}>
            {state.organization.organizations.map(o => <option key={o.id} value={o.id}>{ar && o.nameAr ? o.nameAr : o.name}</option>)}
          </select>
        </label>
      )}
      <button type="button" className="px-button px-button-outline" onClick={async () => {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets store/session after auth change
        try {await frappeApi.logout();} finally {window.location.href = `/${locale}/sign-in`;}
      }}><LogOut size={15}/> {ar ? 'خروج' : 'Sign out'}</button>
    </div>
  );
}
