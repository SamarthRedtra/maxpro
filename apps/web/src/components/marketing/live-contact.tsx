import {MessageCircle} from 'lucide-react';
import {pick,type MarketingLocale} from '@/lib/marketing-content';
import {publicGet} from '@/lib/server/frappe';

/** Live contact card. The WhatsApp number is the one staff set in AqarPro AI Settings. */
export async function LiveContact({locale}:{locale:MarketingLocale}){
 const t=(en:string,ar:string)=>pick(locale,[en,ar]),number=(await publicGet<{whatsapp:string|null}>('aqarpro.api.public.get_assistant_contact'))?.whatsapp;
 const shown=number?.replace(/^974(\d{4})(\d{4})$/,'974 $1 $2');
 return <div className="mk-contact-form">
  <span className="mk-label">{t('WHATSAPP','واتساب')}</span>
  <h2>{t('Write to us.','راسلنا.')}</h2>
  {number?<><p>{t('Tell us about your properties and your team. We answer on WhatsApp.','أخبرنا عن عقاراتك وفريقك. نرد عليك عبر واتساب.')}</p>
   <p className="mk-contact-number"><bdi dir="ltr">+{shown}</bdi></p>
   <a className="mk-button mk-primary" href={`https://wa.me/${number}?text=${encodeURIComponent(t('Hi, I have a question about AqarPro.','مرحبًا، لدي سؤال عن عقار برو.'))}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>{t('Open WhatsApp','افتح واتساب')}</a></>
   :<p>{t('We cannot show our number right now. AqarPro AI at the bottom of the page can help you.','لا يمكننا عرض رقمنا الآن. يمكن لعقار برو AI أسفل الصفحة مساعدتك.')}</p>}
 </div>;
}
