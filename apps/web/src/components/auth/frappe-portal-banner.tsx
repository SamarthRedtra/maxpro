'use client';
/** What still stops this person from publishing, said before they press Publish. The server checks it again. */
import {useLocale} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {useSession} from '@/lib/session-store';

export function FrappePortalPublishBanner() {
  const ar = useLocale() === 'ar';
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const {session} = useSession();
  const person = session?.user, canPublish = session?.organization?.capabilities?.canPublishPortals;
  if (!person || canPublish === undefined) return null;
  const blocker = !canPublish
    ? [t('You can publish once AqarPro has approved your papers. Prepare the listing now; it keeps.', 'يمكنك النشر بعد أن يعتمد عقار برو أوراقك. جهّز الإعلان الآن وسيبقى محفوظًا.'), t('Send your papers', 'إرسال الأوراق'), '/workspace/verification']
    : !person.emailVerified
      ? [t('Confirm your email before you publish.', 'أكّد بريدك الإلكتروني قبل النشر.'), t('Confirm my email', 'تأكيد البريد'), '/account#contacts']
      : person.mobileNeeded
        ? [t('Add your mobile number before you publish, so customers and AqarPro can reach you.', 'أضف رقم جوالك قبل النشر ليتمكن العملاء وعقار برو من الوصول إليك.'), t('Add my mobile', 'إضافة الجوال'), '/account#contacts']
        : null;
  return blocker && <p className="ag-setup-callout" role="status">{blocker[0]} <Link href={blocker[2]}>{blocker[1]}</Link></p>;
}
