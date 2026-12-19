import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Noto_Sans_Myanmar } from "next/font/google";
import { SmoothScrollProvider } from "@/components/motion/smooth-scroll";
import "./globals.css";

const notoMyanmar = Noto_Sans_Myanmar({
  subsets: ["myanmar"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-myanmar",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "AC — Agentic Coding Roadmap · Open Learning Dimension", template: "%s · AC" },
  description:
    "Open-access 3D Agentic Coding learning roadmap — 3 structured levels, 13 curated free resources, personal engineering notes, and local progress tracking with zero sign-in.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#050a14" },
    { media: "(prefers-color-scheme: light)", color: "#f4f8fb" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){var r=document.documentElement;try{var s=localStorage.getItem("ac-theme");var d=s?s==="dark":true;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}try{var f=localStorage.getItem("ac-festive");var n=new Date(),m=n.getMonth();var inS=m===11||(m===0&&n.getDate()<=6);var fy=m===0?n.getFullYear():n.getFullYear()+1;var mt=f?/^(on|off):(\\d{4})$/.exec(f):null;var on=inS&&(mt&&+mt[2]===fy?mt[1]==="on":true);r.classList.toggle("festive",on);}catch(e){}try{if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: no-preference)").matches){r.setAttribute("data-intro","pending");setTimeout(function(){r.removeAttribute("data-intro")},2500);}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`dark ${GeistSans.variable} ${GeistMono.variable} ${notoMyanmar.variable}`}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
