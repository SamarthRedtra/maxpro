import {Check, Clock3, Plug} from 'lucide-react';
import {isFrappeMode} from '@/lib/data-mode';
import {pick, type Bilingual, type MarketingLocale} from '@/lib/marketing-content';
import {roadmapAgents, roadmapAreas, type RoadmapStatus} from '@/lib/roadmap-content';
import {FinalCTA, MarketingLayout, PageHero, SectionHeading, TextLink} from './marketing-layout';

const statuses: Record<RoadmapStatus, {label: Bilingual; meaning: Bilingual; Icon: typeof Check}> = {
  now: isFrappeMode
    ? {label: ['Works now', 'يعمل الآن'], meaning: ['You can use it today.', 'يمكنك استخدامه اليوم.'], Icon: Check}
    : {label: ['In the demo', 'في التجربة'], meaning: ['Try it here with made-up data.', 'جرّبه هنا ببيانات خيالية.'], Icon: Check},
  connect: {label: ['Needs a connection', 'يحتاج إلى اتصال'], meaning: ['Built. It starts when the outside service is connected.', 'جاهز، ويبدأ عند ربط الخدمة الخارجية.'], Icon: Plug},
  planned: {label: ['Planned', 'مخطط له'], meaning: ['Not built yet. The order can change.', 'لم يُبنَ بعد، وقد يتغير الترتيب.'], Icon: Clock3},
};

function Status({status, locale}: {status: RoadmapStatus; locale: MarketingLocale}) {
  const {label, Icon} = statuses[status];
  return <span className={`mk-road-status mk-road-${status}`}><Icon size={14} aria-hidden="true"/>{pick(locale, label)}</span>;
}

export function RoadmapPage({locale}: {locale: MarketingLocale}) {
  const t = (en: string, ar: string) => pick(locale, [en, ar]);
  return <MarketingLayout>
    <PageHero locale={locale} eyebrow={t('WHAT COMES NEXT', 'ما القادم')} title={t('What works today.\nWhat we build next.', 'ما يعمل اليوم.\nوما نبنيه بعده.')}
      body={t('AqarPro starts in Qatar, with the daily work of agencies. These are the six areas we build, in order, and how far each one is.', 'يبدأ عقار برو في قطر من العمل اليومي للوكالات. هذه المجالات الستة التي نبنيها بالترتيب، ومدى تقدم كل منها.')}/>
    <section className="mk-section container">
      <dl className="mk-road-key">{(Object.keys(statuses) as RoadmapStatus[]).map(status => <div key={status}><dt><Status status={status} locale={locale}/></dt><dd>{pick(locale, statuses[status].meaning)}</dd></div>)}</dl>
      <ol className="mk-road-areas">{roadmapAreas.map((area, i) => <li key={area.id} id={area.id}>
        <span className="mk-road-number" aria-hidden="true">{i + 1}</span>
        <div><span className="mk-label">{pick(locale, area.audience)}</span><h2>{pick(locale, area.title)}</h2><p>{pick(locale, area.body)}</p></div>
        <ul>{area.items.map(([status, en, ar]) => <li key={en}><span>{t(en, ar)}</span><Status status={status} locale={locale}/></li>)}</ul>
      </li>)}</ol>
    </section>
    <section className="mk-section mk-stone"><div className="container">
      <SectionHeading index={t('AI HELPERS', 'مساعدو الذكاء الاصطناعي')} title={t('One assistant.\nA helper for each job.', 'مساعد واحد.\nولكل مهمة من يساعد فيها.')}
        body={t('They answer from your saved records only. They do not make up prices, availability or returns, and nothing is published or sent before a person approves it.', 'يجيبون من سجلاتك المحفوظة فقط، ولا يختلقون أسعارًا أو توفرًا أو عوائد، ولا يُنشر أو يُرسل شيء قبل موافقة شخص.')}/>
      <ul className="mk-road-agents">{roadmapAgents.map(agent => <li key={agent.title[0]}><h3>{pick(locale, agent.title)}</h3><p>{pick(locale, agent.body)}</p><Status status={agent.status} locale={locale}/></li>)}</ul>
      <p className="mk-fine mk-road-note">{t('AqarPro is software for advertising and managing property. It is not a broker.', 'عقار برو برنامج للإعلان عن العقارات وإدارتها، وليس وسيطًا عقاريًا.')}</p>
      <TextLink href="/pricing">{t('See the plans', 'اطّلع على الباقات')}</TextLink>
    </div></section>
    <FinalCTA locale={locale}/>
  </MarketingLayout>;
}

/** The six areas in short, on the home page. */
export function RoadmapTeaser({locale}: {locale: MarketingLocale}) {
  const t = (en: string, ar: string) => pick(locale, [en, ar]);
  return <section className="mk-section container"><div className="mx-section-intro"><SectionHeading index={t('WHAT COMES NEXT', 'ما القادم')} title={t('Six areas, built in order.', 'ستة مجالات، نبنيها بالترتيب.')}/><TextLink href="/roadmap">{t('See what works today', 'شاهد ما يعمل اليوم')}</TextLink></div>
    <ol className="mk-road-teaser">{roadmapAreas.map((area, i) => <li key={area.id}><span className="mk-road-number" aria-hidden="true">{i + 1}</span><b>{pick(locale, area.title)}</b><small>{pick(locale, area.audience)}</small></li>)}</ol></section>;
}
