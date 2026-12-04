import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cámara del celular",
  robots: { index: false, follow: false },
};

export default function PhoneCameraLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
