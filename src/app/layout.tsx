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
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col font-sans selection:bg-cyan-500/25 selection:text-cyan-200">
        <AirQualityProvider>{children}</AirQualityProvider>
      </body>
    </html>
  );
}
