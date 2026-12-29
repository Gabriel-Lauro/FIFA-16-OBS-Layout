import type { Metadata } from "next";
import { Anybody, Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const anybody = Anybody({ variable: "--font-anybody", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Copa do Mundo",
  description: "Inscrição e sorteio da Copa do Mundo de FIFA 16.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${anybody.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
