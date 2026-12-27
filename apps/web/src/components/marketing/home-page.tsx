import Image from 'next/image';
import {pricingVisible} from '@/lib/pricing-visibility';
import {Globe2, House, Megaphone, MessageCircle, UserCheck} from 'lucide-react';
import {Link} from '@/i18n/navigation';
import {isFrappeMode} from '@/lib/data-mode';
import {geminiPlans,isOffered} from '@/lib/gemini-product';
import {commercialNote, pick, type MarketingLocale} from '@/lib/marketing-content';
import {sitePhotos} from '@/lib/site-photos';
import {AssistanceExample} from './assistance-example';
import {FocusedShot} from './focused-shot';
import {LiveHomePlans} from './live-plans';
import {DemoCTA, FinalCTA, MarketingLayout, SectionHeading, TextLink} from './marketing-layout';
import {ProductPreview} from './product-preview';

/** The product for agencies and owners: /for-agencies, and the home page of the browser demo, which has no published homes. */
export function MarketingHome({locale}: {locale: MarketingLocale}) {
  const t = (en: string, ar: string) => pick(locale, [en, ar]);
  const path = [
    ['/features/property-management', t('Create', 'أنشئ'), t('One record for each property', 'سجل واحد لكل عقار')],
    ['/features/ai-assistance', t('Prepare', 'جهّز'), t('Texts in English and Arabic', 'نصوص بالعربية والإنجليزية')],
    ['/features/publish-and-promote', t('Promote', 'روّج'), t('Portals, ads and sharing', 'بوابات وإعلانات ومشاركة')],
    ['/features/leads-and-inbox', t('Follow up', 'تابع'), t('A next step for each enquiry', 'خطوة تالية لكل استفسار')],
  ];
  const reasons = [
    {Icon: House, title: t('One record for each property', 'سجل واحد لكل عقار'), body: t('Facts, photos, price and both languages live together. Every text and advert starts from the same details.', 'تجتمع الحقائق والصور والسعر واللغتان في مكان واحد. ومن هذه التفاصيل يبدأ كل نص وإعلان.')},
    {Icon: Globe2, title: t('Property portals', 'البوابات العقارية'), providers: 'Property Finder · Qatar Living', body: t('Listing facts, media and destination checks. Official partner access required.', 'حقائق العقار والوسائط وفحوص الوجهة. يتطلب وصولاً رسمياً من الشريك.')},
    {Icon: Megaphone, title: t('Paid advertising', 'الإعلانات المدفوعة'), providers: isOffered('google-ads') ? 'Facebook · Instagram · Google Ads' : 'Facebook · Instagram', body: t('Creative, a proposed budget and separate approvals. Account and housing eligibility required.', 'محتوى وميزانية مقترحة وموافقات مستقلة. يتطلب أهلية الحساب والإعلانات العقارية.')},
    {Icon: MessageCircle, title: t('Direct sharing', 'المشاركة المباشرة'), providers: `WhatsApp Business · ${t('Property pages', 'صفحات العقارات')}`, body: t('Prepare a property link or reply. Official messaging access and valid consent are required for delivery.', 'جهّز رابط عقار أو رداً. يتطلب التسليم وصولاً رسمياً للمراسلة وموافقة صالحة.')},
    {Icon: UserCheck, title: t('A person approves every step', 'موافقة شخص على كل خطوة'), body: t('Suggested texts, budgets and publishing all wait for your team.', 'تنتظر النصوص المقترحة والميزانيات والنشر موافقة فريقك.')},
  ];
  const audiences = [
    {photo: sitePhotos.owner, role: t('Property owner', 'مالك العقار'), need: t('“I have a property to let.”', '«لديّ عقار للإيجار.»'), body: t('Save the essentials, add photos and review your listing without learning a complicated system.', 'احفظ الأساسيات وأضف الصور وراجع الإعلان بخطوات واضحة.')},
    {photo: sitePhotos.broker, role: isFrappeMode ? t('Agent', 'وكيل عقاري') : t('Independent broker', 'وسيط مستقل'), need: t('“I need my conversations in order.”', '«أحتاج إلى تنظيم محادثاتي.»'), body: t('Keep listings, enquiries and your next follow-up close, even on your phone.', 'اجمع الإعلانات والاستفسارات والمتابعة التالية، حتى على هاتفك.')},
    {photo: sitePhotos.manager, role: t('Agency manager', 'مدير وكالة'), need: t('“What needs our attention today?”', '«ما الذي يحتاج انتباهنا اليوم؟»'), body: t('Find reviews, campaign blockers and enquiries that need an owner.', 'اعثر على المراجعات وعوائق الحملات والاستفسارات دون مسؤول.')},
    {photo: sitePhotos.marketing, role: t('Marketing specialist', 'متخصص تسويق'), need: t('“Let’s get this property ready.”', '«لنجهّز هذا العقار.»'), body: t('Prepare channel copy, creative and budgets from the same saved facts.', 'جهّز نصوص القنوات والمحتوى والميزانيات من الحقائق المحفوظة نفسها.')},
  ];
  const followUp = [
    [t('Understand the enquiry', 'افهم الاستفسار'), t('Review the source-grounded summary and confirm requirements.', 'راجع الملخص المرتكز إلى المصدر وأكّد المتطلبات.')],
    [t('Give the follow-up an owner', 'حدّد مسؤول المتابعة'), t('Assign an agent and record the next action and date.', 'عيّن وكيلاً وسجّل الخطوة التالية وموعدها.')],
    [t('Move towards a viewing', 'تقدّم نحو المعاينة'), t('Compare saved properties, prepare a reply and record a viewing.', 'قارن العقارات المحفوظة وجهّز رداً وسجّل معاينة.')],
  ];
  return <MarketingLayout><div className="mx-home">
    <section className="mx-hero">
      <div className="mx-hero-photo"><Image src={sitePhotos.hero.src} alt={pick(locale, sitePhotos.hero.alt)} fill sizes="100vw" loading="eager" fetchPriority="high"/></div>
      <div className="container">
        <div className="mx-hero-copy">
          <div className="mk-hero-top"><h1>{t('Manage your properties.', 'أدر عقاراتك.')}<br/>{t('Make room for growth.', 'وافتح مجالاً للنمو.')}</h1></div>
          <div className="mk-hero-intro">
            <p>{t('Your listings, marketing and enquiries, brought together. Let AI-assisted preparation handle the first draft, so your team can focus on the next client.', 'إعلاناتك وتسويقك واستفساراتك في مكان واحد. ابدأ بمسودة تُجهّزها المساعدة الذكية، ليركّز فريقك على العميل التالي.')}</p>
            <div className="mk-actions"><DemoCTA locale={locale}/><TextLink href="/how-it-works">{t('See how it works', 'شاهد كيف تعمل المنصة')}</TextLink></div>
            <p className="mk-fine">{t('Explore a fictional, browser-local demo. No live AI or provider connections.', 'استكشف تجربة خيالية محلية في المتصفح. دون ذكاء اصطناعي أو اتصال فعلي بالمزوّدين.')}</p>
          </div>
        </div>
        <div className="mx-hero-product"><FocusedShot locale={locale} screen="hero" priority alt={t('Marina-facing apartment: saved facts and next channel action', 'شقة بإطلالة على المارينا: الحقائق المحفوظة والخطوة التالية للقنوات')}/></div>
        <nav className="mx-path" aria-label={t('From listing to enquiry', 'من الإعلان إلى الاستفسار')}>{path.map(([href, label, body]) => <Link key={href} href={href}><strong>{label}</strong><span>{body}</span></Link>)}</nav>
      </div>
    </section>

    <section className="mk-section mx-why"><div className="container mx-why-grid">
      <div className="mx-why-intro">
        <SectionHeading title={t('More ways to reach people.\nOne place to prepare.', 'طرق أكثر للوصول.\nومكان واحد للتجهيز.')} body={t('Every channel starts with the same property. Choose the purpose, then review what that destination needs.', 'تبدأ كل قناة بالعقار نفسه. اختر الهدف ثم راجع ما تحتاجه الوجهة.')}/>
        <TextLink href="/integrations">{t('Channels & prerequisites', 'القنوات ومتطلباتها')}</TextLink>
      </div>
      <div>
        <ul className="mx-reasons">{reasons.map(({Icon, title, providers, body}) => <li key={title}>
          <Icon size={22} strokeWidth={1.75} aria-hidden="true"/>
          <div><h3>{title}</h3>{providers && <p className="mx-providers"><bdi>{providers}</bdi><span>{t('Providers not connected', 'المزوّدون غير متصلين')}</span></p>}<p>{body}</p></div>
        </li>)}</ul>
        <p className="mk-fine">{t('Google Business Profile: planned for eligible businesses and officially supported capabilities. Eligibility unverified. Provider names do not imply partnerships.', 'Google Business Profile: مخطط للأنشطة المؤهلة والقدرات المدعومة رسمياً. الأهلية غير مؤكدة. أسماء المزوّدين لا تعني وجود شراكات.')}</p>
      </div>
    </div></section>

    <section className="mk-section mx-story-section" id="product-story"><div className="container">
      <SectionHeading title={t('From your first listing\nto your next enquiry.', 'من إعلانك الأول\nإلى استفسارك التالي.')} body={t('Four connected moments. One place to keep the work moving.', 'أربع محطات مترابطة. ومكان واحد لمواصلة العمل.')}/>
      <ProductPreview locale={locale}/>
      <p className="mk-fine">{t('Working prototype · fictional data · local preparation only. No publishing, ad spend or messages leave the browser.', 'نموذج تفاعلي · بيانات خيالية · تجهيز محلي فقط. لا نشر أو إنفاق إعلاني أو إرسال رسائل خارج المتصفح.')}</p>
    </div></section>

    <section className="mk-section mx-who"><div className="container">
      <div className="mx-section-intro"><SectionHeading title={t('A smaller portfolio.\nOr a whole agency day.', 'محفظة صغيرة.\nأو يوم وكالة كامل.')}/><TextLink href="/solutions/agencies">{t('A day at a fictional agency', 'يوم في وكالة خيالية')}</TextLink></div>
      <div className="mx-mosaic">{audiences.map(({photo, role, need, body}) => <article key={role}>
        <div className="mx-mosaic-photo"><Image src={photo.src} alt="" fill sizes="(max-width: 760px) 100vw, 720px"/></div>
        <div className="mx-mosaic-text"><p className="mx-role">{role}</p><h3>{need}</h3><p>{body}</p></div>
      </article>)}</div>
    </div></section>

    <section className="mk-section mx-ai" id="ai-capabilities"><div className="container">
      <div className="mx-section-intro"><SectionHeading title={t('Less repetitive work.\nMore time for your clients.', 'مهام متكررة أقل.\nووقت أكثر لعملائك.')} body={t('Turn supplied information into a useful starting point. Inspect the source, review the suggestion and choose what to keep.', 'حوّل المعلومات المقدمة إلى بداية مفيدة. افحص المصدر وراجع الاقتراح واختر ما تحتفظ به.')}/><TextLink href="/features/ai-assistance">{t('Explore AI assistance', 'استكشف المساعدة الذكية')}</TextLink></div>
      <AssistanceExample locale={locale}/>
      <p className="mk-fine">{t('Also in the demo: bilingual copy, campaign drafts, enquiry summaries and matching from confirmed requirements.', 'أيضاً في التجربة: نصوص باللغتين ومسودات حملات وملخصات استفسارات ومطابقة من متطلبات مؤكدة.')} {t('Deterministic demo rules. No live AI model.', 'قواعد تجريبية حتمية. دون نموذج AI فعلي.')}</p>
    </div></section>

    <section className="mk-section mx-crm"><div className="container mx-crm-grid">
      <div>
        <SectionHeading title={t('An enquiry is the start\nof a relationship.', 'الاستفسار بداية\nلعلاقة مع العميل.')} body={t('Know the property they asked about, who is following up and what needs to happen next. Keep the context with the conversation.', 'اعرف العقار المطلوب ومن يتابع الاستفسار وما الخطوة التالية. احتفظ بالسياق مع المحادثة.')}/>
        <ul className="mx-crm-steps">{followUp.map(([title, body]) => <li key={title}><h3>{title}</h3><p>{body}</p></li>)}</ul>
        <TextLink href="/features/leads-and-inbox">{t('See the enquiry workflow', 'شاهد مسار الاستفسارات')}</TextLink>
        <p className="mk-fine">{t('Fictional records. Replies stay local; property availability and messaging consent require verification.', 'سجلات خيالية. تبقى الردود محلية؛ يتطلب توفر العقار وموافقة المراسلة تحققاً.')}</p>
      </div>
      <div className="mx-crm-proof"><FocusedShot locale={locale} screen="follow" alt={t('Actual enquiry context: linked property, assigned agent and viewing action', 'سياق الاستفسار الفعلي: العقار والوكيل المسؤول وخطوة المعاينة')}/><TextLink href="/workspace/inbox?lead=LE-2101">{t('Open this fictional enquiry', 'افتح هذا الاستفسار الخيالي')}</TextLink></div>
    </div></section>

    <section className="mk-section mx-plans"><div className="container">
      {pricingVisible && <><div className="mx-section-intro"><SectionHeading title={t('Start with your portfolio.', 'ابدأ بمحفظتك.')} body={pick(locale, commercialNote)}/><TextLink href="/pricing">{t('Compare illustrative plans', 'قارن الباقات التوضيحية')}</TextLink></div>
      {isFrappeMode ? <LiveHomePlans locale={locale}/> : <div className="mk-live-grid">{geminiPlans.map(p => <article className="mk-plan mk-live-plan" key={p.id}>
        <h3>{p.id === 'agency' ? t('Agency', 'الوكالة') : p.label}</h3>
        <p className="mk-plan-price"><bdi>QAR {p.monthlyQar?.toLocaleString('en-US')}{p.id === 'agency' ? '+' : ''}</bdi><small>{t('per month', 'شهرياً')}</small></p>
      </article>)}</div>}</>}
      <div className="mx-next"><p>{t('AqarPro is being built in six areas, in order.', 'نبني عقار برو في ستة مجالات، بالترتيب.')}</p><TextLink href="/roadmap">{t('See what works today', 'شاهد ما يعمل اليوم')}</TextLink></div>
    </div></section>

    <FinalCTA locale={locale}/>
  </div></MarketingLayout>;
}
