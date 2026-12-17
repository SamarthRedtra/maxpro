'use client';
/** Frappe mode: invitation acceptance and the workspace session bar that replaces the fictional persona
 * switcher. Signing in and joining live in auth-flow.tsx. Full page loads after auth changes are deliberate:
 * they reset the workspace store and cookie state. */
import {useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {LogOut} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {FrappeError} from '@/lib/frappe/client';
import {frappeApi, type InviteInfo, type SessionInfo} from '@/lib/frappe-repository';
import {AuthFrame} from './auth-page';
import {ConsentBoxes, consentPayload, noConsents} from './consent-boxes';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {activeOrganizationId} from '@/lib/organization-engine';

const ROLE_NAMES: Record<string, [string, string]> = {agent: ['an agent', 'وكيل'], manager: ['a manager', 'مدير'], owner: ['an owner', 'مالك'], broker: ['a broker', 'وسيط'], landlord: ['a property owner', 'مالك عقار']};

const useAr = () => useLocale() === 'ar';
const errorText = (e: unknown) => (e instanceof FrappeError || e instanceof Error ? e.message : String(e));

export function InviteAccept({token}: {token: string}) {
  const ar = useAr();
  const locale = useLocale();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [consents, setConsents] = useState(noConsents);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    frappeApi.getInvite(token).then(i => {setInvite(i); setFullName(i.fullName && i.fullName !== i.email ? i.fullName : '');}).catch(e => setError(errorText(e)));
  }, [token]);
  const needsSignIn = invite?.userExists && invite.signedInAs !== invite.email;
  return (
    <AuthFrame>
      <div className="auth-flow">
        <header className="auth-head"><h1>{invite ? (ar ? `انضم إلى ${invite.organizationName}` : `Join ${invite.organizationName}`) : (ar ? 'دعوة الفريق' : 'Team invitation')}</h1>
          <p>{invite ? <>{ar ? `بصفة ${ROLE_NAMES[invite.role]?.[1] ?? invite.role}، باستخدام ` : `As ${ROLE_NAMES[invite.role]?.[0] ?? invite.role}, with `}<bdi dir="ltr">{invite.email}</bdi></> : error ? null : (ar ? 'جار التحقق من الدعوة…' : 'Checking your invitation…')}</p></header>
        <form className="auth-form" onSubmit={async e => {
          e.preventDefault();
          if (!invite?.userExists && !consents.terms) {setError(ar ? 'وافق على الشروط وسياسة الخصوصية للمتابعة.' : 'Accept the Terms and Privacy policy to continue.'); return;}
          setBusy(true); setError('');
          try {
            await frappeApi.acceptInvite({token, full_name: fullName, password, locale, ...(invite?.userExists ? {} : {consents: consentPayload(consents)})});
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload resets store/session after auth change
            window.location.href = `/${locale}/workspace`;
          } catch (err) {setError(errorText(err)); setBusy(false);}
        }}>
          {invite && !invite.userExists && <>
            <label className="auth-field">{ar ? 'اسمك' : 'Your name'}<span className="auth-input"><input required maxLength={140} autoComplete="name" dir="auto" value={fullName} onChange={e => setFullName(e.target.value)}/></span></label>
            <label className="auth-field"><span>{ar ? 'كلمة مرور من 10 أحرف أو أكثر' : 'Password, 10 characters or more'} <small>{ar ? 'اختياري' : 'optional'}</small></span><span className="auth-input"><input type="password" dir="ltr" minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}/></span></label>
            <ConsentBoxes value={consents} onChange={v => {setConsents(v); setError('');}}/>
          </>}
          {error && <p role="alert" className="auth-alert">{error}</p>}
          {invite && (needsSignIn
            ? <Link className="auth-submit" href={`/sign-in?email=${encodeURIComponent(invite.email)}&next=${encodeURIComponent(`/${locale}/invite/${token}`)}`}>{ar ? 'سجّل الدخول للقبول' : 'Sign in to accept'}</Link>
            : <button className="auth-submit" disabled={busy}>{ar ? 'قبول والانضمام' : 'Accept and join'}</button>)}
        </form>
      </div>
    </AuthFrame>
  );
}

/** Replaces the fictional persona switcher in Frappe mode. */
export function SessionBar() {
  const ar = useAr();
  const locale = useLocale();
  const {state, organizationCommand, hydrated} = useGeminiDemo();
  const [session, setSession] = useState<SessionInfo | null>(null);
  useEffect(() => {
    frappeApi.session().then(s => {
      setSession(s);
      // People who only look for homes have no workspace; their page is the account.
      if (s.authenticated && !s.memberships.length && !s.user?.platformAdmin) window.location.replace(`/${locale}/account`);
    }).catch(() => setSession(null));
  }, [locale]);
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
