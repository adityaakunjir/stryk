import type { Metadata, Viewport } from "next";
import { Inter, Bebas_Neue } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { PlayerProvider } from "@/components/player-context";
import { RealtimeProvider } from "@/components/realtime-provider";
import { DraftProvider } from "@/lib/draft-context";
import { AuroraBackground } from "@/components/aurora-background";
import { PwaRegister } from "@/components/pwa-register";
import { DesktopGate } from "@/components/desktop-gate";
import { DESKTOP_GATE_SCRIPT } from "@/lib/desktop-gate";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--stryk-font-inter" });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", display: "swap", variable: "--stryk-font-bebas" });

export const viewport: Viewport = {
  themeColor: "#151515",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://stryk.games"),
  applicationName: "STRYK",
  appleWebApp: { capable: true, title: "STRYK", statusBarStyle: "default" },
  title: "STRYK | Your Football Identity",
  description:
    "Build your football identity with real matches, real stats, and premium player cards.",
  openGraph: {
    title: "STRYK | Your Football Identity",
    description: "Build your football identity with real matches, real stats, and premium player cards.",
    siteName: "STRYK",
    type: "website"},
  twitter: {
    card: "summary_large_image",
    title: "STRYK | Your Football Identity",
    description: "Build your football identity with real matches, real stats, and premium player cards."}};

import { Toaster } from "sonner";

export default function RootLayout({
  children}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${inter.variable} ${bebas.variable}`}
      // The desktop-gate script below sets an attribute on <html> before hydration.
      suppressHydrationWarning
    >
      <head>
        {/* Runs during parsing, before first paint: desktop never flashes the app. */}
        <script dangerouslySetInnerHTML={{ __html: DESKTOP_GATE_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <DesktopGate>
          <PwaRegister />
          <AuthProvider>
            <PlayerProvider>
              <DraftProvider>
                <AuroraBackground />
                {children}
                <RealtimeProvider />
                <Toaster theme="dark" position="top-center" offset={16} mobileOffset={{ top: "max(12px, env(safe-area-inset-top))" }} toastOptions={{ style: { background: "#1D1D1B", border: "1px solid rgba(255,255,255,0.12)", color: "#F5F3EE", borderRadius: 18, fontSize: 14 } }} />
              </DraftProvider>
            </PlayerProvider>
          </AuthProvider>
        </DesktopGate>
      </body>
    </html>
  );
}
