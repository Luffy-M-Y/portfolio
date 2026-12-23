import type { Metadata } from "next";
import { Geist, Anybody, Hanken_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import "./portfolio.css";

const geist = Geist({ subsets: ["latin"] });
const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "M-Y_DIG — P. Manassé YAMEOGO · Portfolio",
  description: "Informaticien en formation en Licence de Développement Web à l'ISCOM, passionné par le développement logiciel et la conception de solutions numériques.",
};

// Active les états de départ des animations avant l'affichage (sauf si l'utilisateur réduit les animations).
const motionScript = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.motion='on'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="fr" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <body className={`${geist.className} bg-[#0f0f0f] text-white antialiased`}>
        <Script id="motion-flag" strategy="beforeInteractive">{motionScript}</Script>
        {children}
      </body>
    </html>
  );
}
