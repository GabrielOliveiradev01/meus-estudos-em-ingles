import type { Metadata } from "next";
import { SupabaseProvider } from "@/components/SupabaseProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "English Stories — Aprenda lendo",
  description:
    "Histórias em inglês com tradução ao toque. Importe PDFs e salve palavras que você não conhece.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased">
        <div className="mx-auto min-h-screen max-w-3xl px-4 py-8 md:px-6">
          <SupabaseProvider>{children}</SupabaseProvider>
        </div>
      </body>
    </html>
  );
}
