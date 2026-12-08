import type { Metadata } from "next";
import { Geist, Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import "./editorial.css";

const geist = Geist({ subsets: ["latin"] });
const display = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-display" });
const sans = Inter({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "M-Y_DIG — P. Manassé YAMEOGO · Portfolio",
  description: "Informaticien en formation en Licence de Développement Web à l'ISCOM, passionné par le développement logiciel et la conception de solutions numériques.",
};

// Active les états de départ des animations avant l'affichage (sauf si l'utilisateur réduit les animations).
const motionScript = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.motion='on'}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className={`${geist.className} bg-[#0f0f0f] text-white antialiased`}>
        <Script id="motion-flag" strategy="beforeInteractive">{motionScript}</Script>
        {children}
      </body>
    </html>
  );
}
