'use client';
/** One shared read of the signed-in person for public pages. Reading it also refreshes the CSRF token. */
import {useSyncExternalStore} from 'react';
import {isFrappeMode} from './data-mode';
import {setCsrfToken} from './frappe/client';
import {frappeApi, type SavedItem, type SessionInfo} from './frappe-repository';

type Snapshot = {session: SessionInfo | null; saved: SavedItem[]; ready: boolean};
const EMPTY: Snapshot = {session: null, saved: [], ready: false};
let snapshot: Snapshot = EMPTY;
let loading: Promise<SessionInfo | null> | null = null;
const listeners = new Set<() => void>();
const set = (next: Partial<Snapshot>) => {snapshot = {...snapshot, ...next}; listeners.forEach(l => l());};

export function refreshSession(): Promise<SessionInfo | null> {
  loading = frappeApi.session().then(async session => {
    setCsrfToken(session.csrfToken);
    const saved = session.authenticated ? await frappeApi.savedItems().catch(() => []) : [];
    set({session, saved, ready: true});
    return session;
  }).catch(() => {set({ready: true}); return null;});
  return loading;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (isFrappeMode && !loading) void refreshSession();
  return () => {listeners.delete(listener);};
};

export const useSession = () => useSyncExternalStore(subscribe, () => snapshot, () => EMPTY);

export async function toggleFavourite(reference: string, title: string, on: boolean) {
  const others = snapshot.saved.filter(s => !(s.kind === 'favourite' && s.reference === reference));
  const before = snapshot.saved;
  set({saved: on ? [{id: reference, kind: 'favourite', reference, title, details: null, alert: false}, ...others] : others});
  try {await (on ? frappeApi.saveItem('favourite', reference, title) : frappeApi.removeItem('favourite', reference));}
  catch (error) {set({saved: before}); throw error;}
}
