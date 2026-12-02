export type CallContact = {
  name: string;
  phone: string;
  role: string | null;
  primary: boolean;
};

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
