'use client';
import {Heart} from 'lucide-react';
import {useLocale} from 'next-intl';
import dynamic from 'next/dynamic';
import {useEffect, useState} from 'react';
import {toggleFavourite, useSession} from '@/lib/session-store';

const AuthDialog = dynamic(() => import('@/components/auth/auth-dialog').then(m => m.AuthDialog), {ssr: false});

/** Google and Apple take the visitor to another site, so the home they tapped waits in this tab until they are back. */
const WAITING = 'aqarpro:save-home';
const WAIT_MS = 30 * 60_000;
const wait = (id: string) => {try {sessionStorage.setItem(WAITING, JSON.stringify({id, at: Date.now()}));} catch {/* Storage is off: they tap the heart again. */}};
function takeWaiting(id: string) {
  try {
    const waiting = JSON.parse(sessionStorage.getItem(WAITING) ?? 'null') as {id: string; at: number} | null;
    if (waiting?.id !== id) return false;
    sessionStorage.removeItem(WAITING);
    return Date.now() - waiting.at < WAIT_MS;
  } catch {return false;}
}

/** Visitors sign in over the page, and the home is saved as soon as they are in. */
export function SaveHome({id, title, label = false}: {id: string; title: string; label?: boolean}) {
  const ar = useLocale() === 'ar';
  const {session, saved} = useSession();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const on = saved.some(s => s.kind === 'favourite' && s.reference === id);
  const save = (value: boolean) => {setError(''); toggleFavourite(id, title, value).catch(e => setError(e instanceof Error ? e.message : String(e)));};
  const signedIn = Boolean(session?.authenticated);
  useEffect(() => {
    if (signedIn && takeWaiting(id)) toggleFavourite(id, title, true).catch(e => setError(e instanceof Error ? e.message : String(e)));
  }, [signedIn, id, title]);
  const text = on ? (ar ? 'محفوظ' : 'Saved') : (ar ? 'حفظ' : 'Save');
  return <>
    <button type="button" className={`save-home${label ? ' save-home-labelled' : ''}`} aria-pressed={on} aria-label={`${text}: ${title}`} onClick={() => session?.authenticated ? save(!on) : setAsking(true)}>
      <Heart size={18} aria-hidden="true" fill={on ? 'currentColor' : 'none'}/>{label && <span>{text}</span>}
    </button>
    {error && <span role="alert" className="save-home-error">{error}</span>}
    {asking && <AuthDialog open onOpenChange={setAsking} title={ar ? 'احفظ هذا العقار' : 'Save this home'} onLeave={() => wait(id)} onDone={() => {setAsking(false); save(true);}}/>}
  </>;
}
