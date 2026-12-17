import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShodhSetu AI — Research workspace",
  description: "Discover scholarly literature and organize research evidence."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
