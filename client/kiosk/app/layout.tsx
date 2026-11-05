import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";
import { qaModeAttributes } from "@/lib/qa-mode";
import { KioskIdleGuard } from "@/components/unithrift/kiosk-idle-guard";
import { KioskConnectionGuard } from "@/components/unithrift/kiosk-connection-guard";
import { fontSans, fontDisplay, fontMono, fontTitle, fontText } from "@/config/fonts";
import { RouteTransition } from "./route-transition";

export const metadata: Metadata = {
  title: "UniThrift Kiosk",
  description: "UniThrift smart locker kiosk",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#F5EFE6",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      suppressHydrationWarning
      data-surface="kiosk"
      lang="en"
      {...qaModeAttributes}
    >
      <head />
      <body
        className={clsx(
          "min-h-screen bg-surface-bg-0 text-text-1 font-sans antialiased",
          fontSans.variable,
          fontDisplay.variable,
          fontMono.variable,
          fontTitle.variable,
          fontText.variable,
        )}
      >
        {/* Forced light: the beige tokens have no dark variant, and the old "dark" default
            ran HeroUI's dark palette under them (Input labels #ECEDEE on beige, ~1.1:1). */}
        <Providers themeProps={{ attribute: "class", defaultTheme: "light", forcedTheme: "light" }}>
          <KioskConnectionGuard>
            <KioskIdleGuard>
              <main className="min-h-screen bg-gradient-to-b from-surface-bg-0 via-surface-bg-1 to-surface-bg-2 px-3 py-4 sm:px-4 md:px-8 md:py-6">
                <div className="mx-auto w-full max-w-[1700px]">
                  <RouteTransition>{children}</RouteTransition>
                </div>
              </main>
            </KioskIdleGuard>
          </KioskConnectionGuard>
        </Providers>
      </body>
    </html>
  );
}
