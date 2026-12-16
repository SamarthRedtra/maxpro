'use client';
import {Heart} from 'lucide-react';
import {useLocale} from 'next-intl';
import dynamic from 'next/dynamic';
import {useState} from 'react';
import {toggleFavourite, useSession} from '@/lib/session-store';

const AuthDialog = dynamic(() => import('@/components/auth/auth-dialog').then(m => m.AuthDialog), {ssr: false});

/** Visitors sign in over the page, and the home is saved as soon as they are in. */
export function SaveHome({id, title, label = false}: {id: string; title: string; label?: boolean}) {
  const ar = useLocale() === 'ar';
  const {session, saved} = useSession();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const on = saved.some(s => s.kind === 'favourite' && s.reference === id);
  const save = (value: boolean) => {setError(''); toggleFavourite(id, title, value).catch(e => setError(e instanceof Error ? e.message : String(e)));};
  const text = on ? (ar ? 'محفوظ' : 'Saved') : (ar ? 'حفظ' : 'Save');
  return <>
    <button type="button" className={`save-home${label ? ' save-home-labelled' : ''}`} aria-pressed={on} aria-label={`${text}: ${title}`} onClick={() => session?.authenticated ? save(!on) : setAsking(true)}>
      <Heart size={18} aria-hidden="true" fill={on ? 'currentColor' : 'none'}/>{label && <span>{text}</span>}
    </button>
    {error && <span role="alert" className="save-home-error">{error}</span>}
    {asking && <AuthDialog open onOpenChange={setAsking} title={ar ? 'احفظ هذا العقار' : 'Save this home'} onDone={() => {setAsking(false); save(true);}}/>}
  </>;
}
