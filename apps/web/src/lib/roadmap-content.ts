import type {Bilingual} from './marketing-content';

/** What customers may read about the product direction. `now` is claimed only for what runs in the real product.
 *  Internal parts of the plan (markets, prices under test, dates) stay out of this file: it is public. */
export type RoadmapStatus = 'now' | 'connect' | 'planned';
type Item = readonly [RoadmapStatus, string, string];
export type RoadmapArea = {id: string; title: Bilingual; audience: Bilingual; body: Bilingual; items: readonly Item[]};

export const roadmapAreas: readonly RoadmapArea[] = [
  {
    id: 'crm', title: ['Enquiries and customers', 'الاستفسارات والعملاء'], audience: ['For agencies', 'للوكالات'],
    body: ['Rental and sales work in one place, so no enquiry is forgotten.', 'أعمال الإيجار والبيع في مكان واحد، حتى لا يضيع أي استفسار.'],
    items: [
      ['now', 'Properties and enquiries in one place', 'العقارات والاستفسارات في مكان واحد'],
      ['now', 'Enquiries shared out to your agents by your rules', 'توزيع الاستفسارات على وكلائك حسب قواعدك'],
      ['now', 'Viewings, follow-ups and stages', 'المعاينات والمتابعات والمراحل'],
      ['now', 'Results by channel', 'النتائج حسب القناة'],
      ['connect', 'Enquiries answered on WhatsApp', 'الرد على الاستفسارات عبر واتساب'],
      ['planned', 'AI that sorts enquiries by how serious they are', 'ذكاء اصطناعي يرتب الاستفسارات حسب جديتها'],
    ],
  },
  {
    id: 'portals', title: ['Property portals', 'البوابات العقارية'], audience: ['For all professionals', 'لجميع المحترفين'],
    body: ['Keep one correct record and send it to each portal through its official connection.', 'احتفظ بسجل واحد صحيح وأرسله إلى كل بوابة عبر اتصالها الرسمي.'],
    items: [
      ['now', 'One record for every channel, with your approval before it goes out', 'سجل واحد لكل القنوات، ولا يُرسل إلا بموافقتك'],
      ['now', 'Missing details and possible duplicates shown early', 'إظهار التفاصيل الناقصة والتكرار المحتمل مبكرًا'],
      ['connect', 'Publishing and price updates on portals that agree', 'النشر وتحديث الأسعار على البوابات الموافِقة'],
      ['connect', 'Portal enquiries in the same inbox', 'استفسارات البوابات في صندوق الوارد نفسه'],
      ['planned', 'A warning when a listing goes out of date', 'تنبيه عندما يصبح الإعلان قديمًا'],
    ],
  },
  {
    id: 'search', title: ['Finding a home', 'البحث عن عقار'], audience: ['For tenants, buyers and investors', 'للمستأجرين والمشترين والمستثمرين'],
    body: ['Homes from advertisers we have checked, in English and Arabic.', 'عقارات من معلنين تحققنا منهم، بالعربية والإنجليزية.'],
    items: [
      ['now', 'Homes from verified advertisers', 'عقارات من معلنين موثقين'],
      ['now', 'Search by area, type, bedrooms and price', 'البحث حسب المنطقة والنوع وغرف النوم والسعر'],
      ['now', 'Saved homes and direct enquiries', 'حفظ العقارات والاستفسار المباشر'],
      ['connect', 'Search in your own words', 'البحث بكلماتك'],
      ['planned', 'Map search and comparison', 'البحث على الخريطة والمقارنة'],
      ['planned', 'Saved searches with alerts', 'حفظ البحث مع التنبيهات'],
      ['planned', 'Viewing requests and agency profiles', 'طلبات المعاينة وصفحات الوكالات'],
    ],
  },
  {
    id: 'management', title: ['Managing rented property', 'إدارة العقارات المؤجرة'], audience: ['For landlords and property managers', 'للملاك ومديري العقارات'],
    body: ['The work that continues after the contract is signed.', 'العمل الذي يستمر بعد توقيع العقد.'],
    items: [
      ['planned', 'Leases, renewals and rent schedules', 'العقود والتجديد ومواعيد الإيجار'],
      ['planned', 'Pages for tenants and landlords', 'صفحات للمستأجرين والملاك'],
      ['planned', 'Maintenance requests and contractors', 'طلبات الصيانة والمقاولون'],
      ['planned', 'Occupancy reports and owner statements', 'تقارير الإشغال وكشوف الملاك'],
    ],
  },
  {
    id: 'projects', title: ['New projects', 'المشاريع الجديدة'], audience: ['For developers', 'للمطورين'],
    body: ['From the first unit list to the last reservation.', 'من أول قائمة وحدات إلى آخر حجز.'],
    items: [
      ['now', 'Developer accounts', 'حسابات المطورين'],
      ['planned', 'Project pages with available units', 'صفحات المشاريع والوحدات المتاحة'],
      ['planned', 'Offers, reservations and commissions', 'العروض والحجوزات والعمولات'],
    ],
  },
  {
    id: 'market', title: ['Market information', 'معلومات السوق'], audience: ['For professionals and investors', 'للمحترفين والمستثمرين'],
    body: ['Asking prices will be called asking prices, never sale prices.', 'ستُسمى الأسعار المطلوبة باسمها، ولن تُعرض على أنها أسعار بيع.'],
    items: [
      ['planned', 'Asking rents and prices by area and type', 'الإيجارات والأسعار المطلوبة حسب المنطقة والنوع'],
      ['planned', 'Supply and demand', 'العرض والطلب'],
      ['planned', 'Performance of your own portfolio', 'أداء محفظتك'],
    ],
  },
];

export const roadmapAgents: readonly {status: RoadmapStatus; title: Bilingual; body: Bilingual}[] = [
  {status: 'connect', title: ['Listings', 'الإعلانات'], body: ['Writes the text in both languages and shows what is missing.', 'يكتب النص باللغتين ويبيّن ما ينقص.']},
  {status: 'connect', title: ['Tenants and buyers', 'المستأجرون والمشترون'], body: ['Finds published homes that fit what they ask for.', 'يجد العقارات المنشورة التي تناسب طلبهم.']},
  {status: 'connect', title: ['Marketing', 'التسويق'], body: ['Drafts campaign texts for your approval.', 'يعدّ مسودات الحملات لموافقتك.']},
  {status: 'connect', title: ['Support', 'الدعم'], body: ['Answers questions about AqarPro and your own records.', 'يجيب عن الأسئلة حول عقار برو وسجلاتك.']},
  {status: 'planned', title: ['Enquiries', 'الاستفسارات'], body: ['Sorts and follows up by your rules.', 'يرتب ويتابع حسب قواعدك.']},
  {status: 'planned', title: ['Viewings', 'المعاينات'], body: ['Arranges times and asks for feedback.', 'ينسق المواعيد ويطلب الآراء.']},
  {status: 'planned', title: ['Property manager', 'إدارة العقار'], body: ['Passes maintenance requests to the right person.', 'يوجّه طلبات الصيانة إلى الشخص المناسب.']},
  {status: 'planned', title: ['Portfolio', 'المحفظة'], body: ['Reports on occupancy, rent and sales.', 'يعدّ تقارير الإشغال والإيجار والمبيعات.']},
];
