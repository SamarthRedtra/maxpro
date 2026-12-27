'use client';
/** Server AI copy proposal (Frappe mode). Uses only saved canonical facts; output is a proposal the
 * human must review and approve. Each request reserves one plan AI credit (refunded on failure). */
import {useState} from 'react';
import {aiSentence, refreshEntitlements} from '@/components/billing/plan-usage';
import {useLocale} from 'next-intl';
import {Sparkles} from 'lucide-react';
import {frappeApi, type ListingCopyProposal} from '@/lib/frappe-repository';
import {Pill} from '@/components/prototype/primitives';

export function AiCopyAssist({propertyId, revision, onProposal}: {propertyId: string; revision: number; onProposal: (p: ListingCopyProposal['proposal']) => void}) {
  const ar = useLocale() === 'ar';
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  return (
    <div className="gm-media-toolbar" role="group" aria-label={ar ? 'مساعد النص الذكي' : 'AI copy assistant'}>
      <button type="button" className="px-button px-button-outline" disabled={busy} onClick={async () => {
        setBusy(true); setStatus('');
        try {
          const result = await frappeApi.generateListingCopy(propertyId, revision);
          onProposal(result.proposal);
          refreshEntitlements();
          setStatus(ar ? `مسودة من ${result.provider === 'template' ? 'قالب الحقائق' : result.model}. ${aiSentence(result.credits, ar)} راجعها قبل الموافقة.` : `Draft from ${result.provider === 'template' ? 'fact template (no model configured)' : result.model}. ${aiSentence(result.credits, ar)} Review before approving.`);
        } catch (e) {
          setStatus(e instanceof Error ? e.message : String(e));
        } finally {setBusy(false);}
      }}><Sparkles size={16}/> {busy ? (ar ? 'جار الإنشاء…' : 'Generating…') : (ar ? 'مسودة ذكية من الحقائق المحفوظة (رصيد واحد)' : 'AI draft from saved facts (1 credit)')}</button>
      <Pill tone="info">{ar ? 'اقتراح · يتطلب مراجعة بشرية' : 'Proposal · human review required'}</Pill>
      {status && <p role="status" className="px-muted-copy">{status}</p>}
    </div>
  );
}
