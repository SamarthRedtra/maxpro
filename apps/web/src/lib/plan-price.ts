import type {PlanDefinition} from './gemini-product';

/** A price as customers read it: “Free”, “QAR 179” or “from QAR 499”. */
export function planPrice(plan: Pick<PlanDefinition, 'monthlyQar' | 'priceFrom'>, locale: string): string {
  const ar = locale === 'ar';
  if (plan.monthlyQar === null) return '—';
  if (plan.monthlyQar === 0) return ar ? 'مجانية' : 'Free';
  const amount = plan.monthlyQar.toLocaleString('en-US'), price = ar ? `${amount} ر.ق` : `QAR ${amount}`;
  return plan.priceFrom ? `${ar ? 'من' : 'from'} ${price}` : price;
}
