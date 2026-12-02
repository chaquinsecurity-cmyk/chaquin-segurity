import type { ClientPlan } from "@/lib/client-file";

/** Provisional monthly prices in COP. Replace when the company confirms rates. */
export const PLAN_PRICES_COP: Record<ClientPlan, number> = {
  camaras: 60000,
  residencial: 189000,
  pyme: 349000,
  empresarial: 590000,
  integral: 890000,
};

export function planPrice(plan: ClientPlan) {
  return PLAN_PRICES_COP[plan];
}
