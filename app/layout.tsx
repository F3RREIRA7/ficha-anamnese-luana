import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Luana Araújo | Psicóloga — Ficha de Anamnese",
  icons: { icon: "/logo.png", apple: "/logo.png" },
  description: "Preencha sua ficha antes do atendimento.",
};
export const viewport: Viewport = { themeColor: "#FDFBFC", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${jakarta.variable} ${inter.variable}`}>
      <body>
        {children}
        <footer className="px-4 pb-8 text-center text-xs text-taupe">Luana Araújo — Psicóloga | CRP 20/13247</footer>
      </body>
    </html>
  );
}
