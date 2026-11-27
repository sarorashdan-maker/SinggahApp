import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/config/brand";
import { AppProvider } from "@/components/providers/AppProvider";

export const metadata: Metadata = {
  title: `${BRAND.appName} — Local Food & Heritage Discovery`,
  description:
    "Explore Kuching heritage lanes and food trails, unlock Kuching Cats, post verified-visit reviews, and redeem local partner perks.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND.appName,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: BRAND.colors.bg,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-amber-500/30 selection:text-amber-200">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
