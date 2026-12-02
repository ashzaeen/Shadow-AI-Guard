import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Archivo, Public_Sans, Chivo_Mono } from "next/font/google";

// Display: a width-axis grotesque, set wide and heavy like stamped label lettering. Body: the US government's reading face.
// Tag: a thermal-printer mono, used only for evidence-tag fields and log rows.
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--f-display", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--f-body", display: "swap" });
const tag = Chivo_Mono({ subsets: ["latin"], variable: "--f-tag", display: "swap" });

export const metadata: Metadata = {
  title: "Shadow AI Guard: Stop Sensitive Data Before It Reaches the AI",
  description: "A Chrome extension and admin console that redacts or blocks personal data, secrets and source code before it reaches ChatGPT, Claude or Gemini. Checked on the device. Only counts are logged. Public Beta.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${tag.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to Content</a>
        {children}
      </body>
    </html>
  );
}
