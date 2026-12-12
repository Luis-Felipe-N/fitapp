import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Macros & Calorias",
  description: "Controle de calorias e macronutrientes",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Macros",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0B0D14",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full antialiased dark">
      <body className="min-h-dvh bg-[#0B0D14] text-[#F3F5FA] flex flex-col pt-[env(safe-area-inset-top)]">
        {children}
      </body>
    </html>
  );
}
