import { connection } from "next/server";
import { Suspense } from "react";
import { AdminChrome } from "@/components/admin-chrome";
import { LogoutForm } from "@/components/session-actions";
import { getAdminSession } from "@/lib/admin-auth";

export const instant = false;

async function AdminHeaderAction() {
  await connection();
  if (!(await getAdminSession())) return null;
  return <LogoutForm action="/api/admin/logout" variant="ghost" />;
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={null}>
      <AdminChrome
        action={
          <Suspense fallback={null}>
            <AdminHeaderAction />
          </Suspense>
        }
      >
        {children}
      </AdminChrome>
    </Suspense>
  );
}
