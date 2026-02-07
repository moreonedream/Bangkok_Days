import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bangkok Days",
  description: "Bangkok restaurant and nightlife portal for Japanese residents",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The locale-specific layout handles <html> and <body> tags.
  // This root layout simply passes through children.
  return children;
}
