import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Santry SOC",
  description: "Painel de operações do Santry SOC, baseado em Bastion por Build Index.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body className="font-sans antialiased">{children}</body></html>;
}
