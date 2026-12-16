'use client';

import {useEffect} from 'react';
import {useSearchParams} from 'next/navigation';
import {useRouter} from '@/i18n/navigation';
import {isFrappeMode} from '@/lib/data-mode';

/** Sends post-signup ?onboarding=1 visits to the dedicated Setup page. */
export function WorkspaceOnboardingRedirect() {
  const search = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (!isFrappeMode() || search.get('onboarding') !== '1') return;
    router.replace('/workspace/setup');
  }, [search, router]);

  return null;
}