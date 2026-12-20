import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShodhSetu AI — Research, reimagined",
  description: "A calm, creative AI workspace to discover papers, explore evidence and research across your documents."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
