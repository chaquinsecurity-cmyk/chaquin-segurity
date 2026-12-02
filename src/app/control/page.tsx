import { connection } from "next/server";
import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin-login-form";
import { DeliverySetup } from "@/components/delivery-setup";
import { Logo } from "@/components/logo";
import { canManageOps, getAdminSession } from "@/lib/admin-auth";
import { getGoogleOAuthApp, connectedGmailEmail } from "@/lib/gmail-oauth";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getRequestLocale } from "@/lib/i18n/locale";
import { isMailConfigured, MAIL_FROM } from "@/lib/mail";
import { countStaff } from "@/lib/staff";

export const metadata: Metadata = {
  title: "Control — CHAQUÍN SECURITY",
  robots: { index: false, follow: false },
};

export default async function ControlPage() {
  await connection();
  const session = await getAdminSession();
  if (session && canManageOps(session)) redirect("/admin");
  if (session && session.role === "supervisor") redirect("/admin");

  const t = getDictionary(await getRequestLocale());
  const canRegister = (await countStaff()) === 0;
  const mailConfigured = await isMailConfigured();
  const oauthReady = Boolean(await getGoogleOAuthApp());
  const mailEmail = (await connectedGmailEmail()) || MAIL_FROM;

  return (
    <main className="relative isolate flex min-h-dvh flex-1 flex-col">
      <Image
        src="/hero-edificio.jpg"
        alt={t.hero.imageAlt}
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_28%] lg:object-[70%_center]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(8,22,16,0.45)_0%,rgba(8,22,16,0.28)_42%,rgba(8,22,16,0.5)_100%)]"
      />

      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-10">
        <Logo size="lg" className="text-white" />
        <h1 className="sr-only">{t.admin.auth.controlTitle}</h1>
        <div className="mt-8 flex w-full max-w-[19rem] flex-col gap-8">
          <DeliverySetup
            mailConfigured={mailConfigured}
            oauthReady={oauthReady}
            email={mailEmail}
          />
          <AdminLoginForm
            canRegister={canRegister}
            compact
            demoPassword={null}
            portal="control"
            redirectTo="/admin"
          />
        </div>
      </div>
    </main>
  );
}
