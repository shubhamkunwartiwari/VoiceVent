import type { Metadata } from "next";
import {
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
  Source_Serif_4,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VoiceVent",
  description:
    "Speak civic complaints in English or Hindi and get a formal municipal complaint letter PDF.",
  openGraph: {
    title: "VoiceVent",
    description:
      "Speak civic complaints in English or Hindi and get a formal municipal complaint letter PDF.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "VoiceVent",
    description:
      "Speak civic complaints in English or Hindi and get a formal municipal complaint letter PDF.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoDevanagari.variable} ${sourceSerif.variable}`}
    >
      <body className="min-h-screen antialiased bg-slate-50 text-slate-950">
        {children}
      </body>
    </html>
  );
}
