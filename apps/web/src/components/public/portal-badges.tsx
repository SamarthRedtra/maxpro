import {Check, Send} from 'lucide-react';
import type {PublicProperty} from '@/lib/frappe-repository';
import {homePortals} from '@/lib/homes';

/** The portals a home is on. "On" only when the portal confirmed it; "Sent to" when the portal has collected it from us. */
export function PortalBadges({p, ar}: {p: PublicProperty; ar: boolean}) {
  const portals = homePortals(p);
  return portals.length > 0 && <div className="px-home-portals">{portals.map(({id, name, live}) => <span key={id} data-live={live || undefined}>
    {live ? <Check size={14} aria-hidden="true"/> : <Send size={13} aria-hidden="true"/>}
    <span>{live ? (ar ? 'على' : 'On') : (ar ? 'أُرسل إلى' : 'Sent to')} <bdi>{name}</bdi></span></span>)}</div>;
}
