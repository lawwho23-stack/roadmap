import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: { default: "AC — A clear path to agentic coding", template: "%s · AC" }, description: "Build your agentic coding skills with ordered learning roadmaps and a carefully curated library of videos, articles, documentation, and courses.", robots: { index: true, follow: true } };
export const viewport: Viewport = { themeColor: "#0b0e14", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" className="dark" data-scroll-behavior="smooth"><body>{children}</body></html>; }
