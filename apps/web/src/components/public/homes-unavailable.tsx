'use client';
import {useLocale} from 'next-intl';
import {useTransition} from 'react';
import {useRouter} from '@/i18n/navigation';

/** Shown when the server cannot be reached, which is not the same as having no homes. */
export function HomesUnavailable() {
  const ar = useLocale() === 'ar', router = useRouter(), [trying, start] = useTransition();
  return <div className="hx-none hx-unavailable" role="status">
    <h2>{ar ? 'لا يمكننا عرض العقارات الآن.' : 'We cannot show the homes right now.'}</h2>
    <p>{ar ? 'حاول مرة أخرى بعد دقيقة.' : 'Please try again in a minute.'}</p>
    <button type="button" className="mk-button mk-outline" disabled={trying} onClick={() => start(() => router.refresh())}>{ar ? 'حاول مرة أخرى' : 'Try again'}</button>
  </div>;
}
