'use client';
/** Verification (KYC): a company uploads its CR, Computer Card and trade license, an owner their QID and title deed;
 * an AqarPro platform admin approves, rejects or asks for more. Portals and ads wait for approval (server: aqarpro/utils/verification.py). */
import {modeText} from '@/lib/live-copy';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {CheckCircle2,Clock,FileText,ShieldCheck,Upload,XCircle} from 'lucide-react';
import {Section,Pill} from '@/components/prototype/primitives';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {messageOf} from '@/components/gemini/frappe-store';
import {frappeApi,type KycKind} from '@/lib/frappe-repository';
import {fileUrl} from '@/lib/frappe/client';
import {can,type OrganizationProfile} from '@/lib/organization-engine';

const ACCEPT='.pdf,.jpg,.jpeg,.png,.webp';
const MAX_BYTES=10*1024*1024;
type KycNumber='cr_number'|'computer_card_number'|'trade_license_number'|'id_number';
type KycDto='cr'|'computerCard'|'tradeLicense'|'id'|'ownership';
/** file: whether the copy must be uploaded (default), may be, or is not asked for. */
type KycPaper={kind:KycKind;dto:KycDto;label:[string,string];hint:[string,string];number?:{field:KycNumber;dto:'crNumber'|'computerCardNumber'|'tradeLicenseNumber'|'idNumber';label:[string,string];optional?:boolean};file?:'required'|'optional'|'none';signatory?:boolean};
const COMPANY_PAPERS:KycPaper[]=[
 {kind:'cr',dto:'cr',label:['Commercial Registration (CR)','السجل التجاري'],hint:['From the Ministry of Commerce and Industry.','صادر عن وزارة التجارة والصناعة.'],number:{field:'cr_number',dto:'crNumber',label:['CR number','رقم السجل التجاري']}},
 {kind:'computer_card',dto:'computerCard',label:['Computer Card (establishment card)','البطاقة المنشأة (كمبيوتر كارد)'],hint:['Establishment card from the Ministry of Interior.','بطاقة المنشأة الصادرة عن وزارة الداخلية.'],number:{field:'computer_card_number',dto:'computerCardNumber',label:['Computer Card number','رقم البطاقة المنشأة']}},
 {kind:'trade_license',dto:'tradeLicense',label:['Trade license','الرخصة التجارية'],hint:['Municipality trade license.','الرخصة التجارية الصادرة عن البلدية.'],number:{field:'trade_license_number',dto:'tradeLicenseNumber',label:['Trade license number','رقم الرخصة التجارية']}},
 // The person who signs for the company (meeting 17.12.26, point 6).
 {kind:'id',dto:'id',signatory:true,file:'optional',label:['Authorised signatory','المفوّض بالتوقيع'],hint:['The person who signs for the company, and their QID. The QID copy is optional.','الشخص المفوّض بالتوقيع عن الشركة ورقم بطاقته الشخصية. نسخة البطاقة اختيارية.'],number:{field:'id_number',dto:'idNumber',label:['Signatory QID number','رقم البطاقة الشخصية للمفوّض']}},
];
/** A freelancer: their QID, and their broker licence number if they have one. */
const FREELANCER_PAPERS:KycPaper[]=[
 {kind:'id',dto:'id',label:['Qatar ID (QID)','البطاقة الشخصية القطرية'],hint:['Both sides in one PDF or photo.','الوجهان في ملف PDF واحد أو صورة.'],number:{field:'id_number',dto:'idNumber',label:['QID number','رقم البطاقة الشخصية']}},
 {kind:'trade_license',dto:'tradeLicense',file:'none',label:['Broker licence','رخصة الوساطة'],hint:['If you have one.','إن وُجدت.'],number:{field:'trade_license_number',dto:'tradeLicenseNumber',label:['Broker licence number (optional)','رقم رخصة الوساطة (اختياري)'],optional:true}},
];
/** An individual owner has no company papers: their QID and the title deed (B8, REG-07). */
const OWNER_PAPERS:KycPaper[]=[
 {kind:'id',dto:'id',label:['Qatar ID (QID)','البطاقة الشخصية القطرية'],hint:['Both sides in one PDF or photo.','الوجهان في ملف PDF واحد أو صورة.'],number:{field:'id_number',dto:'idNumber',label:['QID number','رقم البطاقة الشخصية']}},
 {kind:'ownership',dto:'ownership',label:['Title deed','سند الملكية'],hint:['Title deed, or the sale agreement if the deed is not issued yet.','سند الملكية، أو عقد البيع إذا لم يصدر السند بعد.']},
];
const papersOf=(org:OrganizationProfile)=>org.type==='landlord'?OWNER_PAPERS:org.type==='broker'?FREELANCER_PAPERS:COMPANY_PAPERS;
const fileMode=(d:KycPaper)=>d.file??'required';
function useCopy(){const ar=useLocale()==='ar';return (en:string,arabic:string)=>modeText(en,arabic,ar);}

function StatusCard({org}:{org:OrganizationProfile}){
 const t=useCopy();const kyc=org.kyc;const owner=org.type==='landlord'||org.type==='broker';
 if(org.verification==='verified')return <div className="ag-kyc-status good"><CheckCircle2 size={22} aria-hidden/><div><strong>{t('You are verified','تم توثيقك')}</strong><p>{t('You can publish to portals and run ads.','يمكنك النشر في البوابات وتشغيل الإعلانات.')}</p></div></div>;
 if(org.verification==='submitted-demo')return <div className="ag-kyc-status pending"><Clock size={22} aria-hidden/><div><strong>{t('Under review by AqarPro','قيد المراجعة لدى عقار برو')}</strong><p>{t('AqarPro is checking your documents; the decision appears here. You can keep adding properties meanwhile.','يراجع عقار برو مستنداتك وسيظهر القرار هنا. يمكنك متابعة إضافة العقارات في الأثناء.')}</p></div></div>;
 if(kyc?.status==='changes-requested')return <div className="ag-kyc-status pending"><Clock size={22} aria-hidden/><div><strong>{t('AqarPro needs a little more','يحتاج عقار برو إلى معلومات إضافية')}</strong><p>{kyc.note}</p></div></div>;
 if(org.verification==='rejected')return <div className="ag-kyc-status bad"><XCircle size={22} aria-hidden/><div><strong>{t('Please update your documents','يرجى تحديث مستنداتك')}</strong><p>{kyc?.note||t('AqarPro could not approve the last submission.','لم يتمكن عقار برو من اعتماد الطلب السابق.')}</p></div></div>;
 return <div className="ag-kyc-status"><ShieldCheck size={22} aria-hidden/><div><strong>{org.type==='broker'?t('Verify your identity to publish','وثّق هويتك للنشر'):owner?t('Verify your ownership to publish','وثّق ملكيتك للنشر'):t('Verify your company to publish','وثّق شركتك للنشر')}</strong><p>{org.type==='broker'?t('Upload your QID once. Publishing to portals and ads starts after AqarPro approves it; everything else works now.','ارفع بطاقتك الشخصية مرة واحدة. يبدأ النشر في البوابات والإعلانات بعد موافقة عقار برو؛ وكل شيء آخر متاح الآن.'):owner?t('Upload two documents once. Publishing to portals and ads starts after AqarPro approves them; everything else works now.','ارفع مستندين مرة واحدة. يبدأ النشر في البوابات والإعلانات بعد موافقة عقار برو؛ وكل شيء آخر متاح الآن.'):t('Upload three documents once and add your authorised signatory. Publishing to portals and ads starts after AqarPro approves them; everything else works now.','ارفع ثلاثة مستندات مرة واحدة وأضف المفوّض بالتوقيع. يبدأ النشر في البوابات والإعلانات بعد موافقة عقار برو؛ وكل شيء آخر متاح الآن.')}</p></div></div>;
}

/** The agency's own KYC page (Frappe mode). */
export function KycForm({org}:{org:OrganizationProfile}){
 const t=useCopy();const {state,reload}=useGeminiDemo();const allowed=can(state.organization,'profile');
 const papers=papersOf(org),company=org.type!=='landlord'&&org.type!=='broker';const [businessName,setBusinessName]=useState(org.businessName),[nameAr,setNameAr]=useState(org.nameAr),[signatory,setSignatory]=useState(org.kyc?.signatoryName??'');
 const [numbers,setNumbers]=useState<Record<string,string>>(()=>Object.fromEntries(papers.flatMap(p=>p.number?[[p.number.field,org.kyc?.[p.number.dto]??'']]:[])));
 const [files,setFiles]=useState<Partial<Record<KycKind,{url:string;name:string}>>>({});
 const [uploading,setUploading]=useState<KycKind|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 const open=org.verification==='verification-pending'||org.verification==='rejected';
 async function upload(kind:KycKind,file:File|undefined){
  if(!file)return;setError('');
  if(file.size>MAX_BYTES){setError(t('The file must be smaller than 10 MB.','يجب أن يكون الملف أصغر من 10 ميغابايت.'));return;}
  setUploading(kind);
  try{const out=await frappeApi.uploadVerificationDocument(org.id,kind,file);setFiles(prev=>({...prev,[kind]:{url:out.file_url,name:file.name}}));}
  catch(e){setError(messageOf(e));}
  finally{setUploading(null);}
 }
 const missing=(company&&(!businessName.trim()||!nameAr.trim()||!signatory.trim()))||papers.some(d=>(d.number&&!d.number.optional&&!numbers[d.number.field].trim())||(fileMode(d)==='required'&&!files[d.kind]));
 async function submit(){
  setBusy(true);setError('');
  try{await frappeApi.submitVerification({organization:org.id,revision:org.revision,...(company?{business_name:businessName.trim(),name_ar:nameAr.trim(),signatory_name:signatory.trim()}:{}),...Object.fromEntries(Object.entries(numbers).map(([k,v])=>[k,v.trim()])),...Object.fromEntries(papers.filter(p=>files[p.kind]).map(p=>[`${p.kind}_document`,files[p.kind]!.url]))});setDone(true);reload();}
  catch(e){setError(messageOf(e));}
  finally{setBusy(false);}
 }
 return <Section title={t('Verification','التوثيق')} subtitle={t('Only your team and AqarPro reviewers can see your documents.','لا يطّلع على مستنداتك سوى فريقك ومراجعي عقار برو.')}>
  <StatusCard org={org}/>
  {org.kyc&&!open&&<dl className="oa-details">{company&&org.kyc.signatoryName&&<div><dt>{t('Authorised signatory','المفوّض بالتوقيع')}</dt><dd>{org.kyc.signatoryName}</dd></div>}{papers.map(d=>{const doc=org.kyc?.documents[d.dto];return <div key={d.kind}><dt>{t(...d.label)}</dt><dd>{(d.number?org.kyc?.[d.number.dto]:'')||(doc?'':'—')}{doc&&<>{d.number?' · ':''}<a href={fileUrl(doc.url)} target="_blank" rel="noopener noreferrer">{t('View file','عرض الملف')}</a></>}</dd></div>;})}</dl>}
  {open&&!done&&<form className="ag-kyc-form" onSubmit={e=>{e.preventDefault();if(!missing&&allowed)void submit();}}>
   {company&&<><label className="px-field">{t('Legal business name (as on the CR)','الاسم التجاري القانوني (كما في السجل التجاري)')}<input value={businessName} maxLength={160} required onChange={e=>setBusinessName(e.target.value)}/></label>
   <label className="px-field">{t('Company name in Arabic','اسم الشركة بالعربية')}<input value={nameAr} dir="rtl" lang="ar" maxLength={160} required onChange={e=>setNameAr(e.target.value)}/></label></>}
   {papers.map(d=><fieldset key={d.kind} className="ag-kyc-document"><legend>{t(...d.label)}</legend><small className="ag-help">{t(...d.hint)}</small>
    {d.signatory&&<label className="px-field">{t('Signatory full name','الاسم الكامل للمفوّض')}<input value={signatory} dir="auto" maxLength={140} required autoComplete="off" onChange={e=>setSignatory(e.target.value)}/></label>}
    {d.number&&<label className="px-field">{t(...d.number.label)}<input value={numbers[d.number.field]} dir="ltr" maxLength={60} required={!d.number.optional} onChange={e=>setNumbers(prev=>({...prev,[d.number!.field]:e.target.value}))}/></label>}
    {fileMode(d)!=='none'&&<label className="ag-kyc-upload"><input type="file" accept={ACCEPT} disabled={!allowed||uploading!==null} onChange={e=>{void upload(d.kind,e.target.files?.[0]);e.target.value='';}}/>{files[d.kind]?<><FileText size={16} aria-hidden/><span>{files[d.kind]!.name}</span><Pill tone="good">{t('Uploaded','تم الرفع')}</Pill></>:<><Upload size={16} aria-hidden/><span>{uploading===d.kind?t('Uploading…','جارٍ الرفع…'):fileMode(d)==='optional'?t('Upload the QID copy (optional)','ارفع نسخة البطاقة (اختياري)'):t('Upload PDF or photo','ارفع ملف PDF أو صورة')}</span></>}</label>}
   </fieldset>)}
   {!allowed&&<p className="gm-error">{t('Only the account owner or a manager can submit verification.','يمكن لمالك الحساب أو المدير فقط تقديم التوثيق.')}</p>}
   <button className="px-button px-button-dark" type="submit" disabled={missing||busy||!allowed||uploading!==null}>{busy?t('Sending…','جارٍ الإرسال…'):t('Send for verification','إرسال للتوثيق')}</button>
   {missing&&<p className="ag-help">{company?t('Add both company names, the three numbers and your authorised signatory with their QID number, and upload the three documents.','أدخل اسمي الشركة والأرقام الثلاثة والمفوّض بالتوقيع ورقم بطاقته، وارفع المستندات الثلاثة.'):org.type==='broker'?t('Add your QID number and upload your QID.','أدخل رقم البطاقة الشخصية وارفع نسختها.'):t('Add your QID number and upload both documents.','أدخل رقم البطاقة الشخصية وارفع المستندين.')}</p>}
  </form>}
  {done&&<p role="status">{t('Sent. AqarPro will review your documents; the decision appears on this page.','تم الإرسال. سيراجع عقار برو مستنداتك وسيظهر القرار في هذه الصفحة.')}</p>}
  {error&&<p role="alert" className="gm-error">{error}</p>}
 </Section>;
}

/** Platform admin: review an agency's KYC submission and approve or reject it. */
export function KycReview({org}:{org:OrganizationProfile}){
 const t=useCopy();const {reload}=useGeminiDemo();const [note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const kyc=org.kyc;
 async function decide(status:'verified'|'rejected'|'info-requested'){setBusy(true);setError('');try{await frappeApi.decideVerification(org.id,status,note.trim());setNote('');reload();}catch(e){setError(messageOf(e));}finally{setBusy(false);}}
 return <div className="ag-kyc-review"><h3>{t('Verification','التوثيق')} <Pill tone={org.verification==='verified'?'good':org.verification==='submitted-demo'?'info':'warning'}>{org.verification==='verified'?t('Verified','موثقة'):org.verification==='submitted-demo'?t('Waiting for review','بانتظار المراجعة'):org.verification==='rejected'?t('Rejected','مرفوضة'):kyc?.status==='changes-requested'?t('Waiting for more information','بانتظار معلومات إضافية'):t('Not submitted','لم تُقدم')}</Pill></h3>
  {!kyc?<p className="ag-help">{t('No documents submitted yet.','لم تُقدم مستندات بعد.')}</p>:<>
   <dl className="oa-details"><div><dt>{t('Legal name','الاسم القانوني')}</dt><dd>{org.type==='landlord'||org.type==='broker'?org.name:[org.businessName,org.nameAr].filter(Boolean).join(' · ')||'—'}</dd></div>{kyc.signatoryName&&<div><dt>{t('Authorised signatory','المفوّض بالتوقيع')}</dt><dd>{kyc.signatoryName}</dd></div>}{papersOf(org).map(d=><div key={d.kind}><dt>{t(...d.label)}</dt><dd>{(d.number?kyc[d.number.dto]:'')||(kyc.documents[d.dto]?'':'—')}{kyc.documents[d.dto]&&<>{d.number?' · ':''}<a href={frappeApi.verificationDocumentUrl(org.id,d.kind)} target="_blank" rel="noopener noreferrer">{t('Open document','فتح المستند')}</a></>}</dd></div>)}<div><dt>{t('Submitted','تاريخ التقديم')}</dt><dd>{kyc.submittedAt?t(kyc.submittedAt,kyc.submittedAt):'—'}</dd></div>{kyc.reviewedAt&&<div><dt>{t('Last decision note','ملاحظة القرار الأخير')}</dt><dd>{kyc.note}</dd></div>}</dl>
   <label className="px-field">{t('Decision note (the advertiser sees this)','ملاحظة القرار (يراها المعلن)')}<textarea rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <div className="ag-action-row"><button type="button" className="px-button px-button-dark" disabled={busy||!note.trim()} onClick={()=>void decide('verified')}>{t('Approve','اعتماد')}</button><button type="button" className="px-button px-button-outline" disabled={busy||!note.trim()} onClick={()=>void decide('info-requested')}>{t('Ask for more information','طلب معلومات إضافية')}</button><button type="button" className="px-button px-button-outline" disabled={busy||!note.trim()} onClick={()=>void decide('rejected')}>{t('Reject','رفض')}</button></div>
  </>}
  {error&&<p role="alert" className="gm-error">{error}</p>}
 </div>;
}
