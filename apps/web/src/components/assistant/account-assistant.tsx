'use client';
/** AqarPro AI on the account page (meeting 17.12.26, point 11): members ask about their company's records
 * without opening the workspace; anyone else gets the visitor assistant. */
import {useCallback} from 'react';
import {frappeApi, type AssistantPage} from '@/lib/frappe-repository';
import {Chat, VisitorAssistant, useT} from './ai-chat';

export function AccountAssistant({organization}: {organization: string | null}) {
  const {t} = useT();
  const ask = useCallback((messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal: AbortSignal) =>
    frappeApi.askAssistant(organization ?? '', messages, page, task, locale, signal), [organization]);
  if (!organization) return <VisitorAssistant/>;
  return <Chat key={organization} ask={ask} page={{}}
    tasks={[
      {id: 'focus', label: t('What needs me first today?', 'ما الذي يحتاج إليّ أولًا اليوم؟')},
      {id: 'waiting', label: t('Which enquiries are waiting for a reply?', 'أي استفسارات تنتظر الرد؟')},
      {id: 'plan', label: t('How much of my plan is used?', 'كم استخدمت من باقتي؟')},
    ]}
    ideas={[t('Is my villa in Al Waab live on AqarPro?', 'هل فيلتي في الوعب منشورة على عقار برو؟')]}
    intro={t('Ask about your properties, enquiries and plan. You approve everything that is published or sent.', 'اسأل عن عقاراتك واستفساراتك وباقتك. لا يُنشر أو يُرسل شيء إلا بموافقتك.')}
    placeholder={t('Ask about your company', 'اسأل عن شركتك')}/>;
}
