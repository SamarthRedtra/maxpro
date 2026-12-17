import type {OnboardingChecklist} from '@/lib/frappe-repository';
import {modeText} from './live-copy';

export type SetupGroupId = 'account' | 'trust' | 'goLive';

export const SETUP_GROUP_ORDER: SetupGroupId[] = ['account', 'trust', 'goLive'];

const GROUP_STEPS: Record<SetupGroupId, string[]> = {
  account: ['contacts', 'profile', 'consent', 'plan', 'team'],
  trust: ['verification'],
  goLive: ['property', 'whatsapp', 'publish'],
};

export function groupChecklistSteps(data: OnboardingChecklist) {
  const byId = Object.fromEntries(data.steps.map(s => [s.id, s]));
  return SETUP_GROUP_ORDER.map(groupId => {
    const steps = GROUP_STEPS[groupId]
      .map(id => byId[id])
      .filter((s): s is NonNullable<typeof s> => !!s);
    const completed = steps.filter(s => s.done).length;
    return {id: groupId, steps, completed, total: steps.length, complete: completed === steps.length && steps.length > 0};
  });
}

export function primaryGoLiveAction(data: OnboardingChecklist, t: (en: string, ar: string) => string, ar: boolean) {
  const goLive = data.steps.filter(s => ['property', 'whatsapp', 'publish'].includes(s.id));
  const property = goLive.find(s => s.id === 'property');
  if (property && !property.done) {
    return {
      href: '/workspace/inventory/new',
      label: t('Add your first property', 'أضف أول عقار'),
    };
  }
  const next = goLive.find(s => !s.done);
  if (next) return {href: next.href, label: modeText(next.label, next.label, ar)};
  const any = data.steps.find(s => !s.done);
  if (any?.id === 'consent') return {href: '/workspace/setup#terms', label: t('Accept the terms', 'وافق على الشروط')};
  if (any) return {href: any.href, label: modeText(any.label, any.label, ar)};
  return {href: '/workspace/inventory', label: t('View your properties', 'عرض عقاراتك')};
}