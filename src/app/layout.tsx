import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { Header } from "../components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MetaCerta", template: "%s | MetaCerta" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="bg-canvas font-sans text-brand antialiased">
        <Header />
        <main className="mx-auto max-w-7xl px-gutter py-8 md:py-12">{children}</main>
      </body>
    </html>
  );
}
