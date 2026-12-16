'use client';
/** AqarPro AI inside the workspace. Its own file, because it reads the workspace data that public pages never load. */
import {useCallback} from 'react';
import {useSearchParams} from 'next/navigation';
import {useGeminiDemo} from '@/components/gemini/demo-provider';
import {frappeApi, type AssistantPage} from '@/lib/frappe-repository';
import {activeOrganizationId} from '@/lib/organization-engine';
import {Chat, useT, type Task} from './ai-chat';

/** The shell keys it by organization, so a conversation never crosses over. */
export function WorkspaceAssistant({path}: {path: string}) {
  const {ar, t} = useT(), {state, reload} = useGeminiDemo(), search = useSearchParams();
  const organization = activeOrganizationId(state.organization);
  const decode = (id?: string | null) => id ? decodeURIComponent(id) : undefined;
  const property = decode(path.match(/^\/workspace\/inventory\/(?!new$|import$)([^/]+)/)?.[1] ?? search.get('property'));
  const enquiry = decode(path.match(/^\/workspace\/leads\/(?!assignment$|viewings$)([^/]+)$/)?.[1] ?? search.get('lead'));
  const open = state.properties[property ?? ''];
  const ask = useCallback((messages: {role: string; content: string}[], page: AssistantPage, task: string | undefined, locale: string, signal: AbortSignal) =>
    frappeApi.askAssistant(organization, messages, page, task, locale, signal), [organization]);
  const tasks: Task[] = [
    ...(open ? [{id: 'missing', label: t('What is missing on this property?', 'ما الذي ينقص هذا العقار؟')}] : []),
    {id: 'focus', label: t('What needs me first today?', 'ما الذي يحتاج إليّ أولًا اليوم؟')},
    {id: 'waiting', label: t('Which enquiries are waiting for a reply?', 'أي استفسارات تنتظر الرد؟')},
    {id: 'attention', label: t('Which drafts are missing details?', 'أي مسودات تنقصها تفاصيل؟')},
    {id: 'plan', label: t('How much of my plan is used?', 'كم استخدمت من باقتي؟')},
  ];
  const ideas = [
    t('Add a property: 2-bed apartment in The Pearl, QAR 11,500 a month, 120 m²', 'أضف عقارًا: شقة بغرفتي نوم في اللؤلؤة، 11,500 ر.ق شهريًا، 120 م²'),
    ...(enquiry ? [t('Write a reply to this customer', 'اكتب ردًا على هذا العميل')] : []),
    ...(open ? [t('Write the title and description', 'اكتب العنوان والوصف')] : []),
  ];
  return <Chat ask={ask} tasks={tasks} ideas={ideas} page={{property, enquiry}} raised={/\/edit$|\/inbox$/.test(path)} onChanged={reload}
    about={open ? (ar ? open.facts.titleAr || open.facts.titleEn : open.facts.titleEn || open.facts.titleAr) || t('Untitled draft', 'مسودة دون عنوان') : undefined}
    intro={t('Ask about your properties and enquiries, or tell me about a new one. You approve everything that is published or sent.', 'اسأل عن عقاراتك واستفساراتك، أو أخبرني عن عقار جديد. لا يُنشر أو يُرسل شيء إلا بموافقتك.')}
    placeholder={t('Ask, or describe a property', 'اسأل أو صف عقارًا')}/>;
}
