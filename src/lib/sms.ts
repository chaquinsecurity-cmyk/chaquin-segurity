import { toWhatsAppDigits } from "@/lib/company";

export async function sendAuthCodeSms(
  phone: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!sid || !token || !from) {
    return { ok: false, error: "config" };
  }

  const to = `+${toWhatsAppDigits(phone)}`;
  const body = new URLSearchParams({
    To: to,
    From: from,
    Body: `CHAQUÍN SECURITY: tu código es ${code}. Vence en 10 minutos.`,
  });

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      },
    );
    if (!response.ok) return { ok: false, error: "send" };
    return { ok: true };
  } catch {
    return { ok: false, error: "send" };
  }
}
