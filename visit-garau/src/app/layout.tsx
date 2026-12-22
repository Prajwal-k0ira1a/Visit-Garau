import type { Metadata } from "next";
import { Jost, Plus_Jakarta_Sans } from "next/font/google";
import { GalleryLoader } from "@/components/landing/GalleryLoader";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Visit Garau", template: "%s · Visit Garau" },
  description: "Capture, explore and experience indoor spaces in 360° and 3D.",
  icons: { icon: "/brand/mark-ink.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jost.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <GalleryLoader />
        {children}
      </body>
    </html>
  );
}
