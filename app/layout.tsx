import "./globals.css";

import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";

const plex = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: { default: "Teilekatalog", template: "%s | Teilekatalog" },
  description: "Technische Bauteile suchen, filtern und vergleichen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={plex.variable}>
      <body>{children}</body>
    </html>
  );
}
