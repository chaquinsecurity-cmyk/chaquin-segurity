export const COMPANY_NAME = "CHAQUÍN SECURITY";
export const COMPANY_EMAIL = "chaquinsecurity@gmail.com";
export const COMPANY_WHATSAPP = "3052728639";
export const COMPANY_WHATSAPP_E164 = `57${COMPANY_WHATSAPP}`;
export const COMPANY_WHATSAPP_DISPLAY = "305 272 8639";

export function companyMailto(subject?: string, body?: string) {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString();
  return query ? `mailto:${COMPANY_EMAIL}?${query}` : `mailto:${COMPANY_EMAIL}`;
}

export function companyWhatsAppHref(message?: string) {
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${COMPANY_WHATSAPP_E164}${text}`;
}

export function toWhatsAppDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("57") && digits.length >= 12) return digits;
  if (digits.length === 10) return `57${digits}`;
  return digits;
}

export function clientWhatsAppHref(phone: string, message?: string) {
  const digits = toWhatsAppDigits(phone);
  if (!digits) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function clientFormMessage(name: string, formUrl: string) {
  return `Hola ${name}, ya quedaste como cliente de CHAQUÍN SECURITY. Completa este formulario con tus datos y las personas autorizadas:\n\n${formUrl}`;
}

export function companyContact(input?: { subject?: string; message?: string }) {
  return {
    email: COMPANY_EMAIL,
    emailHref: companyMailto(input?.subject, input?.message),
    whatsapp: COMPANY_WHATSAPP_DISPLAY,
    whatsappHref: companyWhatsAppHref(input?.message),
    phoneHref: `tel:+${COMPANY_WHATSAPP_E164}`,
  };
}
