import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { Header } from "../components/Header";
import { AccountNavigation } from "../components/AccountNavigation";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MetaCerta", template: "%s | MetaCerta" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html suppressHydrationWarning lang="pt-BR" className={GeistSans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{__html:'try{const t=localStorage.getItem("mc:theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}'}}/>
      </head>
      <body className="bg-canvas font-sans text-brand antialiased">
        <AccountNavigation>
          <Header />
          <main className="mx-auto max-w-7xl px-gutter py-8 md:py-12">{children}</main>
        </AccountNavigation>
      </body>
    </html>
  );
}
