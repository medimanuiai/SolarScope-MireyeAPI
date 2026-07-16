import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolarScope AI — Solar Investment Intelligence",
  description:
    "AI-powered geospatial investment platform. Find the best places in America to invest in solar using Mireye intelligence data.",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>☀️</text></svg>",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden bg-[#05050f] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
