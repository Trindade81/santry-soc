import type { Metadata } from "next";
import "./globals.css";

// Fonts come from the system stack defined in globals.css, so the build needs no external network access.
export const metadata: Metadata = {
  title: "Santry SOC — Painel",
  description: "Painel de operações do Santry SOC, com dados do Wazuh.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
