import type { Metadata } from "next";
import { AirQualityProvider } from "@/components/shared/AirQualityContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmogShield AI — Your Intelligent Urban Air Quality Assistant",
  description:
    "Understand your air. Protect your family. Make smarter everyday decisions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 font-sans text-slate-50">
        <AirQualityProvider>{children}</AirQualityProvider>
      </body>
    </html>
  );
}
