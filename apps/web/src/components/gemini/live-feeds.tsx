'use client';
/** Live tokenized partner feeds (Frappe mode). URLs are secrets: share them only with the partner. */
import {useCallback, useEffect, useState} from 'react';
import {useLocale} from 'next-intl';
import {Copy, RefreshCw} from 'lucide-react';
import {frappeApi, type FeedInfo} from '@/lib/frappe-repository';
import {getConnector} from '@/lib/gemini-product';
import {Notice, Pill, Section} from '@/components/prototype/primitives';
import {useGeminiDemo} from './demo-provider';
import {activeOrganizationId, can} from '@/lib/organization-engine';

export function LiveFeeds() {
  const ar = useLocale() === 'ar';
  const {state, hydrated} = useGeminiDemo();
  const org = activeOrganizationId(state.organization);
  const [feeds, setFeeds] = useState<FeedInfo[] | null>(null);
  const [message, setMessage] = useState('');
  const load = useCallback(() => {frappeApi.feeds(org).then(setFeeds).catch(e => setMessage(e instanceof Error ? e.message : String(e)));}, [org]);
  useEffect(() => {if (hydrated && org !== 'LOADING') load();}, [hydrated, org, load]);
  const canPublish = can(state.organization, 'publish');
  return (
    <Section title={ar ? 'روابط التغذية المباشرة' : 'Live partner feed URLs'} subtitle={ar ? 'تحتوي كل تغذية على اللقطات المعتمدة فقط من مهام النشر النشطة. التدوير يلغي الرابط السابق فوراً.' : 'Each feed contains only approved snapshots from active publishing jobs. Rotating a token revokes the previous URL immediately.'}>
      {!feeds && !message && <p className="px-muted-copy">{ar ? 'جار التحميل…' : 'Loading…'}</p>}
      {message && <p role="status" className="gm-error">{message}</p>}
      {feeds && <div className="px-table-scroll" role="region" aria-label={ar ? 'روابط التغذية' : 'Feed URLs'} tabIndex={0}><table className="px-table">
        <thead><tr><th>{ar ? 'الوجهة' : 'Destination'}</th><th>{ar ? 'العقارات' : 'Listings'}</th><th>{ar ? 'آخر جلب' : 'Last partner fetch'}</th><th>{ar ? 'الرابط' : 'Feed URL'}</th><th/></tr></thead>
        <tbody>{feeds.map(f => <tr key={f.destination}>
          <td><b>{getConnector(f.destination).name}</b><br/><small>…{f.tokenHint}</small></td>
          <td>{f.items}</td>
          <td>{f.lastFetchAt ? new Date(f.lastFetchAt).toLocaleString(ar ? 'ar-QA' : 'en-QA') : <Pill tone="warning">{ar ? 'لم يُجلب بعد' : 'Never fetched'}</Pill>}<br/><small>{f.fetchCount} {ar ? 'مرة' : 'fetches'}</small></td>
          <td>{f.urls ? Object.entries(f.urls).map(([fmt, url]) => <div key={fmt}><button type="button" className="px-button px-button-outline" onClick={() => {void navigator.clipboard.writeText(url); setMessage(ar ? `تم نسخ رابط ${fmt.toUpperCase()}.` : `${fmt.toUpperCase()} URL copied. Share it only with the partner.`);}}><Copy size={13}/> {fmt.toUpperCase()}</button></div>) : <small>{ar ? 'يتطلب صلاحية النشر' : 'Requires publish permission'}</small>}</td>
          <td>{canPublish && <button type="button" className="px-button px-button-outline" onClick={async () => {
            if (!window.confirm(ar ? 'سيتوقف الرابط الحالي فوراً. متابعة؟' : 'The current URL stops working immediately. Continue?')) return;
            try {await frappeApi.rotateFeed(org, f.destination); setMessage(ar ? 'تم تدوير الرمز. أرسل الرابط الجديد للشريك.' : 'Token rotated. Send the new URL to the partner.'); load();}
            catch (e) {setMessage(e instanceof Error ? e.message : String(e));}
          }}><RefreshCw size={13}/> {ar ? 'تدوير' : 'Rotate'}</button>}</td>
        </tr>)}</tbody>
      </table></div>}
      <Notice>{ar ? 'تنتقل المهمة إلى "في التغذية" عند أول جلب من الشريك، ولا تصبح "مقبولة" إلا بتأكيد من الشريك.' : 'A job moves to "in feed" on the first partner fetch and becomes "accepted" only after partner confirmation.'}</Notice>
    </Section>
  );
}
