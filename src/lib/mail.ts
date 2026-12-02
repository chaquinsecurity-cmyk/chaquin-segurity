import nodemailer from "nodemailer";
import { COMPANY_EMAIL, COMPANY_NAME } from "@/lib/company";
import {
  connectedGmailEmail,
  isGmailConnected,
  sendViaGmailApi,
} from "@/lib/gmail-oauth";
import type { Lead } from "@/lib/leads";
import { isSmtpConfigured, saveStoredSmtpPass, smtpPassword } from "@/lib/smtp-store";

export const MAIL_FROM = COMPANY_EMAIL;
export const MAIL_FROM_NAME = COMPANY_NAME;

export async function mailSender() {
  return (await connectedGmailEmail()) || MAIL_FROM;
}

export async function isMailConfigured() {
  return (await isGmailConnected()) || (await isSmtpConfigured());
}

function gmailTransport(pass: string) {
  const user = process.env.SMTP_USER || MAIL_FROM;
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export function normalizeAppPassword(value: string) {
  return value.replace(/\s+/g, "");
}

export async function connectGmail(password: string) {
  const pass = normalizeAppPassword(password);
  if (pass.length < 8 || pass.length > 64) {
    return { ok: false as const, error: "invalid" as const };
  }
  try {
    await gmailTransport(pass).verify();
  } catch {
    return { ok: false as const, error: "send" as const };
  }
  await saveStoredSmtpPass(pass);
  return { ok: true as const };
}

async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const pass = await smtpPassword();
  if (pass) {
    try {
      await gmailTransport(pass).sendMail({
        from: `"${MAIL_FROM_NAME}" <${MAIL_FROM}>`,
        to: input.to,
        replyTo: MAIL_FROM,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });
      return { ok: true };
    } catch (error) {
      console.error("Gmail SMTP send failed", error);
    }
  }

  const gmail = await sendViaGmailApi(input);
  if (gmail.ok) return { ok: true };
  if (gmail.error === "send") return gmail;
  if (!pass) return { ok: false, error: "config" };
  return { ok: false, error: "send" };
}

export async function sendClientFormEmail(input: {
  to: string;
  clientName: string;
  formUrl: string;
}): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const subject = "CHAQUÍN SECURITY — Completa los datos de tu servicio";
  const text = [
    `Hola ${input.clientName},`,
    "",
    "Ya quedaste como cliente de CHAQUÍN SECURITY.",
    "Necesitamos que completes este formulario con la razón social o los datos de persona natural, la dirección y las personas autorizadas para contestar si hay una novedad:",
    "",
    input.formUrl,
    "",
    "El enlace es personal y vence en 30 días.",
    "",
    COMPANY_NAME,
    MAIL_FROM,
  ].join("\n");

  const html = `
    <div style="font-family:Georgia,serif;color:#18181b;line-height:1.5">
      <p>Hola ${escapeHtml(input.clientName)},</p>
      <p>Ya quedaste como cliente de <strong>${COMPANY_NAME}</strong>.</p>
      <p>Completa este formulario con la razón social o los datos de persona natural, la dirección y las personas autorizadas para contestar si hay una novedad.</p>
      <p style="margin:24px 0">
        <a href="${escapeHtml(input.formUrl)}"
           style="display:inline-block;background:#0c2318;color:#eef6f0;padding:12px 18px;text-decoration:none;border-radius:2px">
          Completar formulario
        </a>
      </p>
      <p style="font-size:13px;color:#52525b">El enlace es personal y vence en 30 días.</p>
      <p>${COMPANY_NAME}<br>${MAIL_FROM}</p>
    </div>
  `;

  return sendMail({ to: input.to, subject, text, html });
}

export async function sendLeadNotification(
  lead: Pick<Lead, "name" | "phone" | "email" | "site_type" | "service" | "details">,
): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const subject = `Nueva solicitud — ${lead.name}`;
  const lines = [
    "Nueva solicitud de diagnóstico en CHAQUÍN SECURITY.",
    "",
    `Nombre: ${lead.name}`,
    `Teléfono: ${lead.phone}`,
    `Correo: ${lead.email || "—"}`,
    `Espacio: ${lead.site_type || "—"}`,
    `Servicio: ${lead.service || "—"}`,
    "",
    lead.details,
  ];
  const text = lines.join("\n");
  const html = `
    <div style="font-family:Georgia,serif;color:#18181b;line-height:1.5">
      <p>Nueva solicitud de diagnóstico en <strong>${COMPANY_NAME}</strong>.</p>
      <p>
        Nombre: ${escapeHtml(lead.name)}<br>
        Teléfono: ${escapeHtml(lead.phone)}<br>
        Correo: ${escapeHtml(lead.email || "—")}<br>
        Espacio: ${escapeHtml(lead.site_type || "—")}<br>
        Servicio: ${escapeHtml(lead.service || "—")}
      </p>
      <p>${escapeHtml(lead.details).replaceAll("\n", "<br>")}</p>
    </div>
  `;

  return sendMail({ to: MAIL_FROM, subject, text, html });
}

export async function sendAuthCodeEmail(
  to: string,
  code: string,
): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const subject = "CHAQUÍN SECURITY — Código de acceso";
  const text = [
    "Tu código de verificación de CHAQUÍN SECURITY es:",
    "",
    code,
    "",
    "Vence en 10 minutos. Si no pediste este código, ignora el mensaje.",
    "",
    COMPANY_NAME,
  ].join("\n");
  const html = `
    <div style="font-family:Georgia,serif;color:#18181b;line-height:1.5">
      <p>Tu código de verificación de <strong>${COMPANY_NAME}</strong> es:</p>
      <p style="font-size:28px;letter-spacing:0.2em;font-weight:600">${escapeHtml(code)}</p>
      <p style="font-size:13px;color:#52525b">Vence en 10 minutos. Si no pediste este código, ignora el mensaje.</p>
    </div>
  `;
  return sendMail({ to, subject, text, html });
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<{ ok: true } | { ok: false; error: "config" | "send" }> {
  const subject = "CHAQUÍN SECURITY — Restablecer contraseña";
  const text = [
    "Recibimos un pedido para restablecer tu contraseña de administrador.",
    "",
    "Abre este enlace (vence en 30 minutos):",
    resetUrl,
    "",
    "Si no pediste este cambio, ignora el mensaje.",
    "",
    COMPANY_NAME,
  ].join("\n");
  const html = `
    <div style="font-family:Georgia,serif;color:#18181b;line-height:1.5">
      <p>Recibimos un pedido para restablecer tu contraseña de administrador de <strong>${COMPANY_NAME}</strong>.</p>
      <p style="margin:24px 0">
        <a href="${escapeHtml(resetUrl)}"
           style="display:inline-block;background:#0c2318;color:#eef6f0;padding:12px 18px;text-decoration:none;border-radius:2px">
          Restablecer contraseña
        </a>
      </p>
      <p style="font-size:13px;color:#52525b">El enlace vence en 30 minutos. Si no pediste este cambio, ignora el mensaje.</p>
    </div>
  `;
  return sendMail({ to, subject, text, html });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
