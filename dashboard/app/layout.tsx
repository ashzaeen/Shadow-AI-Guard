import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "Shadow AI Guard: Admin", description: "Metadata-only AI usage dashboard" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
