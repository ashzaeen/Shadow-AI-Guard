import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Host_Grotesk, Atkinson_Hyperlegible_Mono } from "next/font/google";

// Console theme: Host Grotesk for what a person reads, Atkinson Hyperlegible Mono for what the system measured.
const host = Host_Grotesk({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-host", display: "swap" });
const mono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--f-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Shadow AI Guard: Stop Sensitive Data Reaching the AI",
  description: "A Chrome extension and admin console that redacts or blocks personal data, secrets and source code before it reaches ChatGPT, Claude or Gemini. Checked on the device. Only counts are logged. Public Beta.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${host.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to Content</a>
        {children}
      </body>
    </html>
  );
}
