import {Link} from '@/i18n/navigation';
import {WhatsAppChatLink} from '@/components/whatsapp-chat-link';
import type {PlanDefinition} from '@/lib/gemini-product';
import {commercialNote,pick,type MarketingLocale} from '@/lib/marketing-content';
import {cyclePrice,monthsFree,planPrice} from '@/lib/plan-price';
import {publicGet} from '@/lib/server/frappe';

/** Plans AqarPro staff show on the website (Product and Commercial Blueprint v1). Refreshed about once a minute; null when the server is unreachable. */
const livePlans=()=>publicGet<PlanDefinition[]>('aqarpro.api.public.list_plans');

/** Who a plan suits. Built from its limits, so it stays true when staff change them. */
function forWhom(plan:PlanDefinition,t:(en:string,ar:string)=>string){
 if(plan.audience==='Developer')return t('Projects and off-plan sales. We agree the terms with you.','للمشاريع والبيع على الخريطة. نتفق معك على الشروط.');
 if(plan.audience==='Freelancer'||plan.audience==='Owner')return t('Owners and freelancers who list on their own.','للملاك والمستقلين الذين يعلنون بأنفسهم.');
 if(plan.listingLimit===null)return t('Many branches or a large portfolio. We agree the limits with you.','لفروع متعددة أو محفظة كبيرة. نتفق معك على الحدود.');
 return t(`A team of up to ${plan.seats}.`,`لفريق يصل إلى ${plan.seats}.`);
}

function PlanCard({plan,locale}:{plan:PlanDefinition;locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),agreed=t('Agreed with you','بالاتفاق معك'),none=t('Not included','غير مشمولة');
 const limits:[string,string][]=[
  [t('Published properties','العقارات المنشورة'),plan.listingLimit===null?agreed:String(plan.listingLimit)],
  [t('Team members','أعضاء الفريق'),plan.seats===null?agreed:String(plan.seats)],
  [t('Property portals','بوابات العقارات'),plan.connectorLimit===null?t('All','الكل'):plan.connectorLimit===0?none:String(plan.connectorLimit)],
  [t('AI credits a week, shared','أرصدة ذكاء اصطناعي أسبوعيًا، مشتركة'),plan.aiCredits===null?agreed:plan.aiCredits===0?none:String(plan.aiCredits)],
  [t('Meta ads','إعلانات ميتا'),plan.meta?t('Included','مشمولة'):none],
 ];
 const monthly=cyclePrice(plan,locale,'Monthly'),yearly=cyclePrice(plan,locale,'Annual'),free=monthsFree(plan);
 const ask=locale==='ar'?`أريد باقة ${plan.label}`:`I would like the ${plan.label} plan`;
 return <article className="mk-plan mk-live-plan" data-plan={plan.id}>
  <h3>{t(plan.label,plan.label)}</h3>
  <p>{forWhom(plan,t)}</p>
  <p className="mk-plan-price mk-price-monthly"><bdi>{monthly.price}</bdi>{monthly.per&&<small>{monthly.per}</small>}</p>
  <p className="mk-plan-price mk-price-annual"><bdi>{yearly.price}</bdi>{yearly.per&&<small>{yearly.per}</small>}{free>0&&<small className="mk-months-free">{t(`${free} months free`,`${free} أشهر مجانًا`)}</small>}</p>
  <dl>{limits.map(([name,value])=><div key={name}><dt>{name}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
  {plan.selfService===false
   ?<><Link className="mk-button mk-outline" href="/contact">{t('Talk to us','تواصل معنا')}</Link><WhatsAppChatLink className="mk-text-link" label={['Ask on WhatsApp','اسأل عبر واتساب']} message={ask}/></>
   :<Link className="mk-button mk-primary" href="/register?as=advertise">{plan.monthlyQar?t('Get started','ابدأ الآن'):t('Start free','ابدأ مجانًا')}</Link>}
 </article>;
}

/** People looking for a home pay nothing (Blueprint v1, Seeker Free). */
function SeekerCard({locale}:{locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]);
 return <article className="mk-plan mk-live-plan" data-plan="seeker">
  <h3>{t('Seeker','الباحث عن عقار')}</h3>
  <p>{t('You are looking for a home to rent or buy.','تبحث عن عقار للإيجار أو الشراء.')}</p>
  <p className="mk-plan-price"><bdi>{planPrice({monthlyQar:0,priceFrom:false},locale)}</bdi></p>
  <dl>{[t('Search and save homes','ابحث واحفظ العقارات'),t('Alerts for new homes','تنبيهات بالعقارات الجديدة'),t('Contact advertisers','تواصل مع المعلنين')].map(item=><div key={item}><dt>{item}</dt><dd>✓</dd></div>)}</dl>
  <Link className="mk-button mk-outline" href="/register?as=seeker">{t('Create a free account','أنشئ حسابًا مجانيًا')}</Link>
 </article>;
}

export async function LivePlans({locale}:{locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),plans=await livePlans();
 if(!plans?.length)return <p className="mk-honest-note" role="status">{t('We cannot show the prices right now. Please try again in a minute.','لا يمكننا عرض الأسعار الآن. حاول مرة أخرى بعد دقيقة.')}</p>;
 const groups=([['Freelancer',t('For owners and freelancers','للملاك والمستقلين')],['Agency',t('For agencies','للوكالات')],['Developer',t('For developers','للمطورين')]] as const)
  .map(([audience,title])=>({audience,title,plans:plans.filter(plan=>plan.audience===audience)})).filter(group=>group.plans.length);
 const yearly=plans.some(plan=>plan.annualQar);
 // The switch works without JavaScript: the checked radio decides which price each card shows (styles/marketing.css).
 return <div className="mk-live-plans">
  {yearly&&<fieldset className="mk-cycle"><legend>{t('Billing','الفوترة')}</legend>
   <label><input type="radio" name="mk-cycle" value="monthly" defaultChecked/>{t('Monthly','شهري')}</label>
   <label><input type="radio" name="mk-cycle" value="annual" className="mk-cycle-annual"/>{t('Yearly · 2 months free','سنوي · شهران مجانًا')}</label>
  </fieldset>}
  {groups.map(group=><section key={group.audience} aria-labelledby={`plans-${group.audience}`}>
   <h2 id={`plans-${group.audience}`}>{group.title}</h2>
   <div className={`mk-live-grid${group.plans.length===1?' is-single':''}`}>{group.plans.map(plan=><PlanCard key={plan.id} plan={plan} locale={locale}/>)}</div>
  </section>)}
  <section aria-labelledby="plans-seeker"><h2 id="plans-seeker">{t('For people looking for a home','للباحثين عن عقار')}</h2><div className="mk-live-grid is-single"><SeekerCard locale={locale}/></div></section>
  <p className="mk-fine">{t('Prices in Qatari riyals. A year paid at once costs ten months. Limits are proposals until AqarPro confirms them.','الأسعار بالريال القطري. الدفع لسنة كاملة يكلّف عشرة أشهر. الحدود مقترحة حتى يعتمدها عقار برو.')} {pick(locale,commercialNote)}</p>
 </div>;
}

/** Home page: the free freelancer plan, the first agency plan and the plan agreed with AqarPro. */
export async function LiveHomePlans({locale}:{locale:MarketingLocale}){
 const plans=await livePlans();
 if(!plans?.length)return null;
 const free=plans.find(plan=>plan.audience==='Freelancer'),agency=plans.find(plan=>plan.audience==='Agency'&&plan.selfService!==false),agreed=plans.find(plan=>plan.audience==='Agency'&&plan.selfService===false);
 return <div className="mk-live-grid mk-home-plans">{[free,agency,agreed].map(plan=>plan&&<PlanCard key={plan.id} plan={plan} locale={locale}/>)}</div>;
}
