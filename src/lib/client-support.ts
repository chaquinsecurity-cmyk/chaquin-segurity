import { COMPANY_EMAIL, companyMailto, companyWhatsAppHref } from "@/lib/company";

const HISTORY_MESSAGE =
  "Hola CHAQUÍN SECURITY, necesito una grabación anterior a 30 días.";

export function getClientSupport() {
  return {
    email: COMPANY_EMAIL,
    emailHref: companyMailto("Historial de cámaras", HISTORY_MESSAGE),
    whatsappHref: companyWhatsAppHref(HISTORY_MESSAGE),
  };
}

export type ClientSupport = ReturnType<typeof getClientSupport>;
