import type {PlanDefinition} from './gemini-product';

export type Cycle = 'Monthly' | 'Annual';

const qar = (amount: number, ar: boolean) => {
  const text = amount.toLocaleString('en-US');
  return ar ? `${text} ر.ق` : `QAR ${text}`;
};

/** A price as customers read it: “Free”, “QAR 199”, “from QAR 2,499” or “Price on request”. */
export function planPrice(plan: Pick<PlanDefinition, 'monthlyQar' | 'priceFrom'>, locale: string): string {
  const ar = locale === 'ar';
  if (plan.monthlyQar === null) return ar ? 'السعر عند الطلب' : 'Price on request';
  if (plan.monthlyQar === 0) return ar ? 'مجانية' : 'Free';
  const price = qar(plan.monthlyQar, ar);
  return plan.priceFrom ? `${ar ? 'من' : 'from'} ${price}` : price;
}

/** The price for the chosen billing: a year paid at once when the plan has a yearly price, else the monthly one. */
export function cyclePrice(plan: Pick<PlanDefinition, 'monthlyQar' | 'priceFrom' | 'annualQar'>, locale: string, cycle: Cycle): {price: string; per: string} {
  const ar = locale === 'ar';
  if (cycle === 'Annual' && plan.annualQar) return {price: qar(plan.annualQar, ar), per: ar ? 'سنويًا' : 'per year'};
  return {price: planPrice(plan, locale), per: plan.monthlyQar ? (ar ? 'شهريًا' : 'per month') : ''};
}

/** What a year paid at once saves against twelve months, in whole months (Blueprint v1: two). */
export function monthsFree(plan: Pick<PlanDefinition, 'monthlyQar' | 'annualQar'>): number {
  if (!plan.monthlyQar || !plan.annualQar) return 0;
  return Math.max(0, Math.round(12 - plan.annualQar / plan.monthlyQar));
}
