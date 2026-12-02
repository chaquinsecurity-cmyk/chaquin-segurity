export const LEAD_STATUSES = [
  "nuevo",
  "contactado",
  "agendado",
  "cerrado",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

const LEAD_STATUS_SET = new Set<string>(LEAD_STATUSES);

export function isLeadStatus(value: string): value is LeadStatus {
  return LEAD_STATUS_SET.has(value);
}

export type LeadListItem = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  service: string | null;
  status: string;
  created_at: string;
};
