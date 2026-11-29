import type { Metadata } from "next";
import "./globals.css";
import "@fontsource/plus-jakarta-sans/latin-400.css";
import "@fontsource/plus-jakarta-sans/latin-500.css";
import "@fontsource/plus-jakarta-sans/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-500.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import "@fontsource/noto-sans-devanagari/devanagari-700.css";
import "@fontsource/source-serif-4/latin-400.css";
import "@fontsource/source-serif-4/latin-600.css";
import "@fontsource/source-serif-4/latin-700.css";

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
    <html lang="en">
      <body className="min-h-screen antialiased bg-slate-50 text-slate-950">
        {children}
      </body>
    </html>
  );
}
