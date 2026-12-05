import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "CER · Ripartizione TIP GSE",
  description:
    "Gestione soci e ripartizione del contributo TIP del GSE per Comunità Energetiche Rinnovabili.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
