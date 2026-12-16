import type { Metadata } from "next";
import { Archivo, Geist_Mono } from "next/font/google";
import Loader from "@/components/Loader";
import Cursor from "@/components/Cursor";
import SmoothScroll from "@/components/SmoothScroll";
import TubeScene from "@/components/TubeScene";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  style: ["normal", "italic"],
});

const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MuseAura — Hydration Eye Gel",
  description: "Truth over trends. A hydrogel eye gel, made honestly.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`}>
      <body>
        <Loader />
        <SmoothScroll />
        <Cursor />
        <TubeScene />
        {children}
      </body>
    </html>
  );
}
