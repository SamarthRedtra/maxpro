'use client';

/**
 * Live only. The company's plan and its shared AI credit pool (meeting 17.12.26, points 17, 21 and 22):
 * credits renew every Sunday, every member sees what is used and left, owners also see who used them,
 * and the warnings come at 75, 90 and 100 percent.
 */
import {ArrowUpRight, Receipt, Sparkles} from 'lucide-react';
import {useLocale} from 'next-intl';
import {useEffect, useState} from 'react';
import {Link} from '@/i18n/navigation';
import {frappeApi, type AiUsage, type Entitlements} from '@/lib/frappe-repository';

const reloaders = new Set<() => void>();
/** Load the plan and usage again everywhere, e.g. after an AI draft or a plan change. */
export function refreshEntitlements() {
  reloaders.forEach(reload => reload());
}

export function useEntitlements(organization: string | null | undefined): Entitlements | null {
  const [data, setData] = useState<{organization: string; value: Entitlements} | null>(null);
  useEffect(() => {
    if (!organization || organization === 'LOADING') return;
    let cancelled = false;
    const load = () => {
      frappeApi.entitlements(organization).then(value => {
        if (!cancelled) setData({organization, value});
      }, () => undefined);
    };
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    reloaders.add(load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      reloaders.delete(load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [organization]);
  return data && data.organization === organization ? data.value : null;
}

function useT() {
  const ar = useLocale() === 'ar';
  return {ar, t: (en: string, arabic: string) => (ar ? arabic : en)};
}

export function renewalDay(date: string, ar: boolean) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(ar ? 'ar-QA-u-nu-latn' : 'en-GB', {weekday: 'long', day: 'numeric', month: 'short'});
}

/** The plain sentence for the pool, e.g. "12 of 100 left this week. They renew on Sunday 28 Dec." */
export function aiSentence(ai: AiUsage, ar: boolean) {
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  if (ai.limit === null) return t(`${ai.used} used this week. Your plan has no fixed weekly limit.`, `استُخدم ${ai.used} هذا الأسبوع. لا حد أسبوعي ثابت في باقتك.`);
  if (ai.limit === 0) return t('AI credits are not included in your plan.', 'أرصدة الذكاء الاصطناعي غير مشمولة في باقتك.');
  const day = renewalDay(ai.renewsOn, ar);
  return t(`${ai.left} of ${ai.limit} left this week. They renew on ${day}.`, `متبقٍ ${ai.left} من ${ai.limit} هذا الأسبوع. تتجدد يوم ${day}.`);
}

export function aiWarning(ai: AiUsage, ar: boolean) {
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  if (ai.warning === 100) return t('Your company has used all its AI credits for this week.', 'استخدمت شركتك كل أرصدة الذكاء الاصطناعي لهذا الأسبوع.');
  if (ai.warning) return t(`Your company has used ${ai.warning}% of this week's AI credits.`, `استخدمت شركتك ${ai.warning}% من أرصدة هذا الأسبوع.`);
  return '';
}

const TOP_PLANS = new Set(['agency', 'enterprise', 'developer', 'freelancer-premium']);

/** The sidebar card: plan name, an upgrade link and the week's AI credits. */
export function PlanNavCard({organization, onNavigate}: {organization: string; onNavigate?: () => void}) {
  const {ar, t} = useT();
  const data = useEntitlements(organization);
  if (!data) return null;
  const {ai} = data;
  const warning = aiWarning(ai, ar);
  return <div className={`ws-plan-card${ai.warning ? ` is-warning-${ai.warning}` : ''}`}>
    <span className="ws-plan-name"><small>{t('Your plan', 'باقتك')}</small><strong>{data.planName}</strong></span>
    {!!ai.limit && <span className="ws-plan-ai">
      <small><Sparkles size={13} aria-hidden="true"/> {t('AI credits this week', 'أرصدة الأسبوع')} <b><bdi>{ai.left} / {ai.limit}</bdi></b></small>
      <meter min={0} max={ai.limit} low={ai.limit * 0.75} high={ai.limit * 0.9} optimum={0} value={Math.min(ai.used, ai.limit)} aria-label={aiSentence(ai, ar)}/>
    </span>}
    {warning && <small className="ws-plan-warning" role="status">{warning}</small>}
    <Link href="/workspace/billing" className="ws-plan-upgrade" onClick={onNavigate}>{TOP_PLANS.has(data.plan) ? t('Plan & usage', 'الباقة والاستخدام') : t('Upgrade plan', 'ترقية الباقة')}<ArrowUpRight size={14} aria-hidden="true"/></Link>
  </div>;
}

/** Billing page: the shared pool and, for owners, who used it. */
export function AiUsagePanel({organization}: {organization: string}) {
  const {ar, t} = useT();
  const data = useEntitlements(organization);
  if (!data) return null;
  const {ai} = data;
  const warning = aiWarning(ai, ar);
  return <section className="px-section ws-ai-usage">
    <div className="px-section-head"><div><h2>{t('AI credits this week', 'أرصدة الذكاء الاصطناعي هذا الأسبوع')}</h2>
      <p>{t('One pool for the whole company. Everyone sees what is used and left; the owner also sees who used it.', 'رصيد واحد للشركة كلها. يرى الجميع المستخدم والمتبقي، ويرى المالك أيضًا من استخدمه.')}</p></div></div>
    <p className="ws-ai-sentence">{aiSentence(ai, ar)}</p>
    {!!ai.limit && <meter className="ws-ai-meter" min={0} max={ai.limit} low={ai.limit * 0.75} high={ai.limit * 0.9} optimum={0} value={Math.min(ai.used, ai.limit)} aria-label={aiSentence(ai, ar)}/>}
    {warning && <p role="status" className="oa-denied">{warning} {t('A bigger plan gives more credits.', 'الباقة الأكبر تمنح أرصدة أكثر.')}</p>}
    {ai.members && <div className="px-table-scroll" tabIndex={0} role="region" aria-label={t('AI credits by member', 'الأرصدة حسب العضو')}>
      <table className="px-table"><thead><tr><th scope="col">{t('Member', 'العضو')}</th><th scope="col">{t('Credits used this week', 'الأرصدة المستخدمة هذا الأسبوع')}</th></tr></thead>
        <tbody>{ai.members.length ? ai.members.map(m => <tr key={m.name}><th scope="row">{m.name}</th><td>{m.credits}</td></tr>)
          : <tr><td colSpan={2}>{t('Nobody has used AI credits this week.', 'لم يستخدم أحد أرصدة هذا الأسبوع.')}</td></tr>}</tbody></table>
    </div>}
  </section>;
}

/** Dashboard: the way to invoices and payment receipts (point 21). */
export function InvoicesLink() {
  const {t} = useT();
  return <Link className="px-text-link" href="/workspace/billing/invoices"><Receipt size={15} aria-hidden="true"/> {t('Invoices & receipts', 'الفواتير والإيصالات')}</Link>;
}

/** Dashboard capacity grid item: the shared weekly pool, the same shape as the other usage rows. */
export function AiCreditsUsage({organization}: {organization: string}) {
  const {ar, t} = useT();
  const data = useEntitlements(organization);
  if (!data) return null;
  const {ai} = data;
  const label = t('AI credits this week', 'أرصدة الذكاء الاصطناعي هذا الأسبوع');
  return <div><span>{label}<b>{ai.limit === null ? `${ai.used} / ${t('Agreed', 'بالاتفاق')}` : ai.limit === 0 ? t('Not included', 'غير مشمولة') : `${ai.used} / ${ai.limit}`}</b></span>
    {!!ai.limit && <meter min={0} max={ai.limit} low={ai.limit * 0.75} high={ai.limit * 0.9} optimum={0} value={Math.min(ai.used, ai.limit)} aria-label={aiSentence(ai, ar)}/>}</div>;
}
