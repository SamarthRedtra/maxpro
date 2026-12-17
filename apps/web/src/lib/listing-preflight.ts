'use client';

import {useEffect, useState} from 'react';
import {canonicalPreflight, type CanonicalProperty} from '@/lib/canonical-property';
import {isOffered, type ConnectorId} from '@/lib/gemini-product';
import {frappeApi} from '@/lib/frappe-repository';
import {isFrappeMode} from '@/lib/data-mode';

/** Keep in sync with aqarpro.connectors.catalog.OUTBOUND_IDS */
export const PREFLIGHT_DESTINATIONS: ConnectorId[] = [
  'property-finder',
  'qatar-living',
  'bayut-dubizzle',
  'meta-catalog',
];

export const DESTINATION_LABELS: Record<string, [string, string]> = {
  'property-finder': ['Property Finder', 'Property Finder'],
  'qatar-living': ['Qatar Living', 'Qatar Living'],
  'bayut-dubizzle': ['Bayut / Dubizzle', 'Bayut / Dubizzle'],
  'meta-catalog': ['Meta catalog', 'كتالوج ميتا'],
};

/** The portals to show to this company. */
export const preflightDestinations = (prepared: readonly string[]) => PREFLIGHT_DESTINATIONS.filter(id => isOffered(id, prepared));

/** Client-side mirror while the draft is unsaved. Server preflight is authoritative after save. */
export function draftPreflightByDestination(property: CanonicalProperty) {
  const out: Record<string, string[]> = {};
  for (const id of PREFLIGHT_DESTINATIONS) {
    out[id] = canonicalPreflight(property, id);
  }
  return out;
}

export function useListingPreflight(propertyId: string, revision: number, saving = false) {
  const [server, setServer] = useState<Record<string, string[]> | null>(null);
  const [checked, setChecked] = useState('');
  const key = `${propertyId}:${revision}`, waits = isFrappeMode && !!propertyId && !saving;

  useEffect(() => {
    // While a change is on its way the server still has the old version, or no property at all yet.
    if (!waits) return;
    let cancelled = false;
    frappeApi
      .getPreflight(propertyId, PREFLIGHT_DESTINATIONS)
      .then(data => {
        if (!cancelled) setServer(data);
      })
      .catch(() => {
        if (!cancelled) setServer(null);
      })
      .finally(() => {
        if (!cancelled) setChecked(key);
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId, key, waits]);

  return {server, loading: waits && checked !== key};
}