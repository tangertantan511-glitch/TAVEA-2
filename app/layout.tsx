import type { Metadata } from "next";
import { Cairo, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cairo",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  title: "TAVÉA PARFUMS — TANGER",
  description: "عطور أصلية فاخرة، بدائل عالية الثبات، ومنتجات تجميل وعناية في طنجة.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${cormorant.variable}`}>
      <body className="font-sans bg-cream text-maroon min-h-screen">
        {children}
      </body>
    </html>
  );
}
