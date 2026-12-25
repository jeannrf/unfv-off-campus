import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Bricolage_Grotesque, Figtree, Kalam } from "next/font/google";
import "./globals.css";

// "latin" already covers Spanish (á, ñ, ¿, «»).
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", axes: ["opsz", "wdth"] });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
// Handwriting, on a few pages only: fetched where it is used, not preloaded everywhere.
const kalam = Kalam({ subsets: ["latin"], weight: "400", variable: "--font-kalam", preload: false });

export const metadata: Metadata = {
  title: { default: "OFF CAMPUS — Lo que el campus no cuenta", template: "%s · OFF CAMPUS" },
  description:
    "Un espacio confidencial para que la comunidad villarrealina reporte acoso, abuso de autoridad, conductas inapropiadas y otras situaciones. Sin cuenta, con código privado de seguimiento.",
  referrer: "no-referrer",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#c4401a", colorScheme: "light" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Reading the request makes every route render per request, which is what
  // lets Next.js stamp the proxy's CSP nonce onto its scripts.
  await headers();
  return (
    <html lang="es-PE" data-scroll-behavior="smooth" className={`${bricolage.variable} ${figtree.variable} ${kalam.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
