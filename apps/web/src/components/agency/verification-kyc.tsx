'use client';
/** Agency verification (KYC): the agency uploads its CR, Computer Card and trade license; an AqarPro platform
 * admin approves or rejects. Portals and ads wait for approval (server: aqarpro/utils/verification.py). */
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
const DOCUMENTS:{kind:KycKind;dto:'cr'|'computerCard'|'tradeLicense';number:'cr_number'|'computer_card_number'|'trade_license_number';label:[string,string];numberLabel:[string,string];hint:[string,string]}[]=[
 {kind:'cr',dto:'cr',number:'cr_number',label:['Commercial Registration (CR)','السجل التجاري'],numberLabel:['CR number','رقم السجل التجاري'],hint:['From the Ministry of Commerce and Industry.','صادر عن وزارة التجارة والصناعة.']},
 {kind:'computer_card',dto:'computerCard',number:'computer_card_number',label:['Computer Card (establishment card)','البطاقة المنشأة (كمبيوتر كارد)'],numberLabel:['Computer Card number','رقم البطاقة المنشأة'],hint:['Establishment card from the Ministry of Interior.','بطاقة المنشأة الصادرة عن وزارة الداخلية.']},
 {kind:'trade_license',dto:'tradeLicense',number:'trade_license_number',label:['Trade license','الرخصة التجارية'],numberLabel:['Trade license number','رقم الرخصة التجارية'],hint:['Municipality trade license.','الرخصة التجارية الصادرة عن البلدية.']},
];
function useCopy(){const ar=useLocale()==='ar';return (en:string,arabic:string)=>ar?arabic:en;}

function StatusCard({org}:{org:OrganizationProfile}){
 const t=useCopy();const kyc=org.kyc;
 if(org.verification==='verified')return <div className="ag-kyc-status good"><CheckCircle2 size={22} aria-hidden/><div><strong>{t('Your agency is verified','وكالتك موثقة')}</strong><p>{t('You can publish to portals and run ads.','يمكنك النشر في البوابات وتشغيل الإعلانات.')}</p></div></div>;
 if(org.verification==='submitted-demo')return <div className="ag-kyc-status pending"><Clock size={22} aria-hidden/><div><strong>{t('Under review by AqarPro','قيد المراجعة لدى عقار برو')}</strong><p>{t('AqarPro is checking your documents; the decision appears here. You can keep adding properties meanwhile.','يراجع عقار برو مستنداتك وسيظهر القرار هنا. يمكنك متابعة إضافة العقارات في الأثناء.')}</p></div></div>;
 if(org.verification==='rejected')return <div className="ag-kyc-status bad"><XCircle size={22} aria-hidden/><div><strong>{t('Please update your documents','يرجى تحديث مستنداتك')}</strong><p>{kyc?.note||t('AqarPro could not approve the last submission.','لم يتمكن عقار برو من اعتماد الطلب السابق.')}</p></div></div>;
 return <div className="ag-kyc-status"><ShieldCheck size={22} aria-hidden/><div><strong>{t('Verify your agency to publish','وثّق وكالتك للنشر')}</strong><p>{t('Upload three documents once. Publishing to portals and ads starts after AqarPro approves them; everything else works now.','ارفع ثلاثة مستندات مرة واحدة. يبدأ النشر في البوابات والإعلانات بعد موافقة عقار برو؛ وكل شيء آخر متاح الآن.')}</p></div></div>;
}

/** The agency's own KYC page (Frappe mode). */
export function KycForm({org}:{org:OrganizationProfile}){
 const t=useCopy();const {state,reload}=useGeminiDemo();const allowed=can(state.organization,'profile');
 const [businessName,setBusinessName]=useState(org.businessName);
 const [numbers,setNumbers]=useState<Record<string,string>>({cr_number:org.kyc?.crNumber??'',computer_card_number:org.kyc?.computerCardNumber??'',trade_license_number:org.kyc?.tradeLicenseNumber??''});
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
 const missing=!businessName.trim()||DOCUMENTS.some(d=>!numbers[d.number].trim()||!files[d.kind]);
 async function submit(){
  setBusy(true);setError('');
  try{await frappeApi.submitVerification({organization:org.id,revision:org.revision,business_name:businessName.trim(),cr_number:numbers.cr_number.trim(),computer_card_number:numbers.computer_card_number.trim(),trade_license_number:numbers.trade_license_number.trim(),cr_document:files.cr!.url,computer_card_document:files.computer_card!.url,trade_license_document:files.trade_license!.url});setDone(true);reload();}
  catch(e){setError(messageOf(e));}
  finally{setBusy(false);}
 }
 return <Section title={t('Agency verification','توثيق الوكالة')} subtitle={t('Your documents stay private to your agency and AqarPro reviewers.','تبقى مستنداتك خاصة بوكالتك ومراجعي عقار برو.')}>
  <StatusCard org={org}/>
  {org.kyc&&!open&&<dl className="oa-details">{DOCUMENTS.map(d=>{const doc=org.kyc?.documents[d.dto];return <div key={d.kind}><dt>{t(...d.label)}</dt><dd>{org.kyc?.[d.dto==='cr'?'crNumber':d.dto==='computerCard'?'computerCardNumber':'tradeLicenseNumber']||'—'}{doc&&<> · <a href={fileUrl(doc.url)} target="_blank" rel="noopener noreferrer">{t('View file','عرض الملف')}</a></>}</dd></div>;})}</dl>}
  {open&&!done&&<form className="ag-kyc-form" onSubmit={e=>{e.preventDefault();if(!missing&&allowed)void submit();}}>
   <label className="px-field">{t('Legal business name (as on the CR)','الاسم التجاري القانوني (كما في السجل التجاري)')}<input value={businessName} maxLength={160} required onChange={e=>setBusinessName(e.target.value)}/></label>
   {DOCUMENTS.map(d=><fieldset key={d.kind} className="ag-kyc-document"><legend>{t(...d.label)}</legend><small className="ag-help">{t(...d.hint)}</small>
    <label className="px-field">{t(...d.numberLabel)}<input value={numbers[d.number]} maxLength={60} required onChange={e=>setNumbers(prev=>({...prev,[d.number]:e.target.value}))}/></label>
    <label className="ag-kyc-upload"><input type="file" accept={ACCEPT} disabled={!allowed||uploading!==null} onChange={e=>{void upload(d.kind,e.target.files?.[0]);e.target.value='';}}/>{files[d.kind]?<><FileText size={16} aria-hidden/><span>{files[d.kind]!.name}</span><Pill tone="good">{t('Uploaded','تم الرفع')}</Pill></>:<><Upload size={16} aria-hidden/><span>{uploading===d.kind?t('Uploading…','جارٍ الرفع…'):t('Upload PDF or photo','ارفع ملف PDF أو صورة')}</span></>}</label>
   </fieldset>)}
   {!allowed&&<p className="gm-error">{t('Only the agency owner or a manager can submit verification.','يمكن لمالك الوكالة أو المدير فقط تقديم التوثيق.')}</p>}
   <button className="px-button px-button-dark" type="submit" disabled={missing||busy||!allowed||uploading!==null}>{busy?t('Sending…','جارٍ الإرسال…'):t('Send for verification','إرسال للتوثيق')}</button>
   {missing&&<p className="ag-help">{t('Add the legal name and the three numbers, and upload the three documents.','أدخل الاسم القانوني والأرقام الثلاثة وارفع المستندات الثلاثة.')}</p>}
  </form>}
  {done&&<p role="status">{t('Sent. AqarPro will review your documents; the decision appears on this page.','تم الإرسال. سيراجع عقار برو مستنداتك وسيظهر القرار في هذه الصفحة.')}</p>}
  {error&&<p role="alert" className="gm-error">{error}</p>}
 </Section>;
}

/** Platform admin: review an agency's KYC submission and approve or reject it. */
export function KycReview({org}:{org:OrganizationProfile}){
 const t=useCopy();const {reload}=useGeminiDemo();const [note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const kyc=org.kyc;
 async function decide(status:'verified'|'rejected'){setBusy(true);setError('');try{await frappeApi.decideVerification(org.id,status,note.trim());setNote('');reload();}catch(e){setError(messageOf(e));}finally{setBusy(false);}}
 return <div className="ag-kyc-review"><h3>{t('Agency verification','توثيق الوكالة')} <Pill tone={org.verification==='verified'?'good':org.verification==='submitted-demo'?'info':'warning'}>{org.verification==='verified'?t('Verified','موثقة'):org.verification==='submitted-demo'?t('Waiting for review','بانتظار المراجعة'):org.verification==='rejected'?t('Rejected','مرفوضة'):t('Not submitted','لم تُقدم')}</Pill></h3>
  {!kyc?<p className="ag-help">{t('No documents submitted yet.','لم تُقدم مستندات بعد.')}</p>:<>
   <dl className="oa-details"><div><dt>{t('Legal name','الاسم القانوني')}</dt><dd>{org.businessName||'—'}</dd></div>{DOCUMENTS.map(d=><div key={d.kind}><dt>{t(...d.label)}</dt><dd>{kyc[d.dto==='cr'?'crNumber':d.dto==='computerCard'?'computerCardNumber':'tradeLicenseNumber']||'—'}{kyc.documents[d.dto]&&<> · <a href={frappeApi.verificationDocumentUrl(org.id,d.kind)} target="_blank" rel="noopener noreferrer">{t('Open document','فتح المستند')}</a></>}</dd></div>)}<div><dt>{t('Submitted','تاريخ التقديم')}</dt><dd>{kyc.submittedAt?.slice(0,16).replace('T',' ')||'—'}</dd></div>{kyc.reviewedAt&&<div><dt>{t('Last decision note','ملاحظة القرار الأخير')}</dt><dd>{kyc.note}</dd></div>}</dl>
   <label className="px-field">{t('Decision note (sent to the agency)','ملاحظة القرار (تُرسل للوكالة)')}<textarea rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label>
   <div className="ag-action-row"><button type="button" className="px-button px-button-dark" disabled={busy||!note.trim()} onClick={()=>void decide('verified')}>{t('Approve agency','اعتماد الوكالة')}</button><button type="button" className="px-button px-button-outline" disabled={busy||!note.trim()} onClick={()=>void decide('rejected')}>{t('Ask for new documents','طلب مستندات جديدة')}</button></div>
  </>}
  {error&&<p role="alert" className="gm-error">{error}</p>}
 </div>;
}
