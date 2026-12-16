import {Link} from '@/i18n/navigation';
import {WhatsAppChatLink} from '@/components/whatsapp-chat-link';
import type {PlanDefinition} from '@/lib/gemini-product';
import {commercialNote,pick,type MarketingLocale} from '@/lib/marketing-content';
import {planPrice} from '@/lib/plan-price';
import {publicGet} from '@/lib/server/frappe';

/** Plans AqarPro staff show on the website. Refreshed about once a minute; null when the server is unreachable. */
const livePlans=()=>publicGet<PlanDefinition[]>('aqarpro.api.public.list_plans');

/** Who a plan suits. Built from its limits, so it stays true when staff change them. */
function forWhom(plan:PlanDefinition,t:(en:string,ar:string)=>string){
 if(plan.audience==='Owner')return t('You rent out or sell your own property.','لمن يؤجر أو يبيع عقاره الخاص.');
 if(plan.listingLimit===null)return t('Many branches or a large portfolio. We agree the limits with you.','لفروع متعددة أو محفظة كبيرة. نتفق معك على الحدود.');
 return t(`A team of up to ${plan.seats}.`,`لفريق يصل إلى ${plan.seats}.`);
}

function PlanCard({plan,locale}:{plan:PlanDefinition;locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),agreed=t('Agreed with you','بالاتفاق معك');
 const limits:[string,string][]=[
  [t('Published properties','العقارات المنشورة'),plan.listingLimit===null?agreed:String(plan.listingLimit)],
  [t('Team members','أعضاء الفريق'),plan.seats===null?agreed:String(plan.seats)],
  [t('Property portals','بوابات العقارات'),plan.connectorLimit===null?t('All','الكل'):String(plan.connectorLimit)],
  [t('AI credits a month','أرصدة الذكاء الاصطناعي شهريًا'),plan.aiCredits===null?agreed:String(plan.aiCredits)],
  [t('Meta ads','إعلانات ميتا'),plan.meta?t('Included','مشمولة'):t('Not included','غير مشمولة')],
 ];
 return <article className="mk-plan mk-live-plan" data-plan={plan.id}>
  <h3>{t(plan.label,plan.label)}</h3>
  <p>{forWhom(plan,t)}</p>
  <p className="mk-plan-price"><bdi>{planPrice(plan,locale)}</bdi>{!!plan.monthlyQar&&<small>{t('per month','شهريًا')}</small>}</p>
  <dl>{limits.map(([name,value])=><div key={name}><dt>{name}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
  {plan.selfService===false
   ?<><Link className="mk-button mk-outline" href="/contact">{t('Talk to us','تواصل معنا')}</Link><WhatsAppChatLink className="mk-text-link" label={['Ask on WhatsApp','اسأل عبر واتساب']} message={locale==='ar'?'أريد باقة المؤسسات':'I would like the Enterprise plan'}/></>
   :<Link className="mk-button mk-primary" href="/register?as=advertise">{t('Start free','ابدأ مجانًا')}</Link>}
 </article>;
}

export async function LivePlans({locale}:{locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),plans=await livePlans();
 if(!plans?.length)return <p className="mk-honest-note" role="status">{t('We cannot show the prices right now. Please try again in a minute.','لا يمكننا عرض الأسعار الآن. حاول مرة أخرى بعد دقيقة.')}</p>;
 const groups=([['Owner',t('For property owners','للملاك')],['Agency',t('For agencies','للوكالات')],['Freelancer',t('For independent brokers','للوسطاء المستقلين')]] as const)
  .map(([audience,title])=>({audience,title,plans:plans.filter(plan=>plan.audience===audience)})).filter(group=>group.plans.length);
 return <div className="mk-live-plans">{groups.map(group=><section key={group.audience} aria-labelledby={`plans-${group.audience}`}>
   <h2 id={`plans-${group.audience}`}>{group.title}</h2>
   <div className={`mk-live-grid${group.plans.length===1?' is-single':''}`}>{group.plans.map(plan=><PlanCard key={plan.id} plan={plan} locale={locale}/>)}</div>
  </section>)}
  <p className="mk-fine">{pick(locale,commercialNote)}</p>
 </div>;
}

/** Home page: the first plan of each group, plus the plan agreed with AqarPro. */
export async function LiveHomePrices({locale}:{locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),plans=await livePlans();
 if(!plans?.length)return null;
 const owner=plans.find(plan=>plan.audience==='Owner'),agency=plans.find(plan=>plan.audience==='Agency'&&plan.selfService!==false),agreed=plans.find(plan=>plan.selfService===false);
 const rows=[[t('Owners','الملاك'),owner],[t('Agencies','الوكالات'),agency],[agreed?t(agreed.label,agreed.label):'',agreed]] as const;
 return <div className="mx-prices">{rows.map(([name,plan])=>plan&&<div key={plan.id}><span>{name}</span><strong><bdi>{planPrice(plan,locale)}</bdi></strong><small>{t('per month','شهريًا')}</small></div>)}</div>;
}
