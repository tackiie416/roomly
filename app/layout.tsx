import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Nav } from "@/components/nav";
import { Interactions } from "@/components/fx/interactions";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

// Sesión 111: tipografía propia del sitio (variable, autoalojada por Next.js
// en el build: el navegador no pide nada a Google).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Roomly",
  description: "Encuentra piso. Encuentra compañeros. Encaja de verdad.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="antialiased">
        <Interactions />
        <Nav />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
