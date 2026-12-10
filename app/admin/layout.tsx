import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Painel | Luana Araújo",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
