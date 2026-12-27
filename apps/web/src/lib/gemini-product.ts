import {isFrappeMode} from './data-mode';
import {listings} from './prototype-data';
/** Contract-aligned demo definitions from the Gemini-supplied PRD.
 * Commercial terms and third-party capabilities are illustrative until approved.
 * No integration here is authenticated or active.
 */
export type ConnectorId = 'property-finder' | 'qatar-living' | 'bayut-dubizzle' | 'meta-catalog' | 'google-ads' | 'ga4' | 'whatsapp' | 'ai-copy';
export type ConnectorCategory = 'Property portals' | 'Marketing' | 'Analytics' | 'Communications' | 'AI';
export type FeedFormat = 'xml' | 'json' | 'csv';
export interface ConnectorDefinition {
  region: string;
  eligibility: 'demo-eligible' | 'confirmation-required';
  operations: string[];
  permissions: string[];
  formats: FeedFormat[];
  mappingVersion: string;
  validationPolicy: string;
  entitlement: 'portal-quota' | 'pro-or-agency' | 'planning-only';
  contractStatus: 'unverified';
  remoteConnectivity: 'none';
  id: ConnectorId;
  name: string;
  category: ConnectorCategory;
  type: string;
  summary: string;
  prerequisites: string[];
  demoFields: string[];
  agreement: string;
}
const baseConnectors: Omit<ConnectorDefinition,'region'|'eligibility'|'operations'|'permissions'|'formats'|'mappingVersion'|'validationPolicy'|'entitlement'|'contractStatus'|'remoteConnectivity'>[] = [
  {id:'property-finder',name:'Property Finder',category:'Property portals',type:'Partner API / feed',summary:'Syndication through an authorized enterprise integration or contracted feed.',prerequisites:['Partner onboarding and access','Listing mapping and compliance checks','Test listing accepted by partner'],demoFields:['English title','Price','Property type','Coordinates','Permit','Photos'],agreement:'Requires approved partner access; API/feed availability must be confirmed.'},
  {id:'qatar-living',name:'Qatar Living',category:'Property portals',type:'Business feed (subject to agreement)',summary:'Prepare a Qatar Living-compatible listing feed after verifying the available partner interface.',prerequisites:['Business publishing agreement','Approved transport and schema','Advertiser authorization'],demoFields:['Category','Price','Location','Description','Contact preferences'],agreement:'Do not assume API or scraping permission. Confirm partner access first.'},
  {id:'bayut-dubizzle',name:'Bayut / Dubizzle',category:'Property portals',type:'Partner feed (subject to region)',summary:'Prepare destination mappings only where the organization and geography are eligible.',prerequisites:['Country and account eligibility','Approved partner credentials','Schema and publishing contract'],demoFields:['Property type','Price','Location','Listing media'],agreement:'Country availability, licensing and publishing entitlement are unverified.'},
  {id:'meta-catalog',name:'Meta property catalogue',category:'Marketing',type:'Catalogue and marketing APIs',summary:'Controlled listing feeds and campaign drafts, subject to market and housing-ad restrictions.',prerequisites:['Meta Business verification','Catalogue and API permissions','Housing policy and consent review'],demoFields:['Listing ID','Availability','Price','Address','Images','Landing page'],agreement:'Catalogue and Marketing API permissions must be checked for the actual business.'},
  {id:'google-ads',name:'Google Ads / PMax',category:'Marketing',type:'Ads APIs / approved feeds',summary:'Google advertising setup with explicit capability and eligibility review.',prerequisites:['Authorized Google Ads account','Feed or campaign eligibility','Consent and conversion strategy'],demoFields:['Landing page','Creative assets','Conversion goals'],agreement:'Do not assume a generic real-estate PMax product feed is supported for every account.'},
  {id:'ga4',name:'Google Analytics 4',category:'Analytics',type:'Web tag + Measurement Protocol',summary:'Consent-aware website and server-side event measurement.',prerequisites:['Owned GA4 property and stream','Tagging and measurement plan','Secret stored server-side'],demoFields:['Event name','Client ID','Event ID','Consent'],agreement:'Measurement Protocol supplements, not replaces, client-side collection.'},
  {id:'whatsapp',name:'WhatsApp Business',category:'Communications',type:'Official Cloud API / BSP',summary:'Opted-in messaging, inbound webhooks and human-managed lead follow-up.',prerequisites:['Verified business number','Webhook and template approval','Consent and opt-out workflow'],demoFields:['Listing link','User opt-in','Template status','Conversation context'],agreement:'Only official WhatsApp Business Platform integrations are permitted.'},
  {id:'ai-copy',name:'AI copy & media assistant',category:'AI',type:'Server-side provider adapter',summary:'Grounded English/Arabic listing drafts and optional media transformations.',prerequisites:['Approved AI provider and data policy','Human factual review','Per-plan credit budget'],demoFields:['Verified listing facts','Language','Draft text','Edit history'],agreement:'No model is connected in this prototype; suggestions remain non-authoritative.'}
];
/** Internal demo capabilities only; proposed transports above are not verified partner support. */
export const connectorCatalog: ConnectorDefinition[] = baseConnectors.map(c=>{
 const outbound=['property-finder','qatar-living','bayut-dubizzle','meta-catalog'].includes(c.id);
 return {...c,region:c.id==='qatar-living'?'Qatar':c.id==='bayut-dubizzle'?'Country eligibility pending':'Qatar / GCC concept; account review required',eligibility:c.id==='bayut-dubizzle'?'confirmation-required':'demo-eligible',operations:outbound?['Normalize property','Preview illustrative mapping','Validate example policy','Queue local simulation']:['Prepare local configuration','Review planned permissions'],permissions:outbound?['Organization publishing authorization (unverified)','Partner schema and transport approval (pending)']:['Account owner approval (pending)','Approved scopes and consent policy (pending)'],formats:outbound?['xml','json','csv']:[],mappingVersion:outbound?`internal-${c.id}-2.0`:'planning-1.0',validationPolicy:outbound?'Canonical facts, bilingual review, media and illustrative required fields; not official provider rules.':'Planning only; no publishing adapter in this prototype.',entitlement:c.category==='Property portals'?'portal-quota':c.id==='meta-catalog'?'pro-or-agency':'planning-only',contractStatus:'unverified',remoteConnectivity:'none'};
});
export type PlanId='starter'|'pro'|'agency'|'agency-starter'|'agency-professional'|'enterprise'|'freelancer-starter'|'freelancer-premium';
export interface PlanDefinition {id:PlanId;label:string;monthlyQar:number|null;listingLimit:number|null;connectorLimit:number|null;aiCredits:number|null;seats:number|null;audience:string;
 /** Sent by the server only (utils/quotas.plan_dto): the real price list lives there, and staff can change it. */
 priceFrom?:boolean;onWebsite?:boolean;selfService?:boolean;meta?:boolean;
 /** A year paid at once (live only; Blueprint v1: ten months). null when the plan has no yearly price. */
 annualQar?:number|null;}
/** The browser demo's three example plans. */
export const geminiPlans:PlanDefinition[]=[
  {id:'starter',label:'Starter',monthlyQar:179,listingLimit:3,connectorLimit:1,aiCredits:5,seats:1,audience:'Private landlord'},
  {id:'pro',label:'Pro',monthlyQar:725,listingLimit:25,connectorLimit:2,aiCredits:50,seats:1,audience:'Independent broker'},
  {id:'agency',label:'Agency / Enterprise',monthlyQar:1800,listingLimit:null,connectorLimit:null,aiCredits:null,seats:null,audience:'Brokerages and developers'}
];
/** Demo enrichment, NOT a provider spec or legal statement. */
export const samplePropertyFacts:Record<string,{titleAr:string;floorPlan:boolean;hasCoordinates:boolean;mediaCount:number;permitApproved:boolean;descriptionEn:boolean;descriptionAr:boolean}>={
  'AQ-10231':{titleAr:'شقة بإطلالة على المارينا',floorPlan:true,hasCoordinates:true,mediaCount:7,permitApproved:true,descriptionEn:true,descriptionAr:true},
  'AQ-10233':{titleAr:'مسكن للتملك الحر في فيفا بحرية',floorPlan:true,hasCoordinates:true,mediaCount:6,permitApproved:true,descriptionEn:true,descriptionAr:true},
  'AQ-10241':{titleAr:'تاون هاوس بفناء داخلي',floorPlan:false,hasCoordinates:true,mediaCount:5,permitApproved:true,descriptionEn:true,descriptionAr:true},
  'AQ-10244':{titleAr:'بنتهاوس مع شرفة وإطلالة',floorPlan:false,hasCoordinates:false,mediaCount:2,permitApproved:false,descriptionEn:true,descriptionAr:false},
  'AQ-10251':{titleAr:'فيلا عائلية بحديقة خاصة',floorPlan:false,hasCoordinates:true,mediaCount:3,permitApproved:false,descriptionEn:true,descriptionAr:true},
  'AQ-10256':{titleAr:'استوديو مشرق في المدينة',floorPlan:false,hasCoordinates:false,mediaCount:0,permitApproved:false,descriptionEn:true,descriptionAr:false}
};

/** Listing overview (Aqar Property Select fields; serializers.OVERVIEW). '' = not said. Labels: [en, ar]. */
export const overviewOptions={
 parking:{label:['Parking','المواقف'],values:{'None':'لا يوجد','Street':'في الشارع','Shared':'مشتركة','Dedicated covered':'مخصصة مغطاة','Dedicated open':'مخصصة مكشوفة'}},
 contractTerm:{label:['Contract term','مدة العقد'],values:{'Monthly':'شهري','6 months':'6 أشهر','Annual':'سنوي','Flexible':'مرن'}},
 acType:{label:['Air conditioning','التكييف'],values:{'Central':'مركزي','Split':'سبليت','Window':'شباك','None':'لا يوجد'}},
 kitchen:{label:['Kitchen','المطبخ'],values:{'Open':'مفتوح','Closed':'مغلق'}},
 commission:{label:['Commission','العمولة'],values:{'None':'لا يوجد','Half month':'نصف شهر','One month':'شهر واحد','2%':'2%','Other':'أخرى'}},
 utilities:{label:['Kahramaa (utilities)','كهرماء (الخدمات)'],values:{'Included':'مشمولة','Not included':'غير مشمولة','Capped':'بحد أقصى'}},
 buildingType:{label:['Building type','نوع المبنى'],values:{'Apartment building':'مبنى شقق','Tower':'برج','Compound':'مجمع سكني','Villa':'فيلا','Standalone':'مستقل'}},
} as const;
export type OverviewKey=keyof typeof overviewOptions;
export type OverviewFacts={[K in OverviewKey]?:string};
export const overviewKeys=Object.keys(overviewOptions) as OverviewKey[];
export const blankOverview:Required<OverviewFacts>={parking:'',contractTerm:'',acType:'',kitchen:'',commission:'',utilities:'',buildingType:''};

export type CanonicalDraft={titleEn:string;titleAr:string;descriptionEn:string;descriptionAr:string;propertyType:string;purpose:'rent'|'sale';priceQar:number;depositQar:number;cheques:number;areaSqm:number;beds:number;baths:number;city:string;district:string;latitude:string;longitude:string;permit:string;permitExpiry:string;ownerApproved:boolean;amenities:string[];rentalFrequency:'month'|'year';furnishing:string;}&OverviewFacts;
export function initialCanonicalDraft(id:string):CanonicalDraft{
 const x=listings.find(p=>p.id===id);if(!x)throw new Error('Unknown sample property');const ready=samplePropertyFacts[id];
 return {titleEn:x.title,titleAr:x.arTitle,descriptionEn:`Sample description for ${x.title}. Human verification required.`,descriptionAr:ready?.descriptionAr?'وصف عقاري توضيحي للمراجعة البشرية.':'',propertyType:x.category,purpose:x.unit==='sale'?'sale':'rent',priceQar:x.price,depositQar:0,cheques:1,areaSqm:x.area,beds:x.beds,baths:x.baths,city:x.city,district:x.locality,latitude:ready?.hasCoordinates?'25.291':'',longitude:ready?.hasCoordinates?'51.542':'',permit:ready?.permitApproved?x.permit:'',permitExpiry:'',ownerApproved:!!ready?.permitApproved,amenities:['Parking','Security'],rentalFrequency:'month',furnishing:'Unspecified',...blankOverview};
}
export const portalDestinationIds:ConnectorId[]=['property-finder','qatar-living','bayut-dubizzle','meta-catalog'];
/** Not part of the launch. The live site names them only to a company that already set one up; empty the list to offer them again. */
const laterChannels:ReadonlySet<string>=new Set(isFrappeMode?['bayut-dubizzle','google-ads']:[]);
export const isOffered=(id:string,prepared:readonly string[]=[]):boolean=>!laterChannels.has(id)||prepared.includes(id);
export function getConnector(id:ConnectorId){return connectorCatalog.find(c=>c.id===id)!;}
