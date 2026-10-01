import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";
import { qaModeAttributes } from "@/lib/qa-mode";
import { KioskIdleGuard } from "@/components/unithrift/kiosk-idle-guard";
import { KioskConnectionGuard } from "@/components/unithrift/kiosk-connection-guard";
import { fontSans, fontDisplay, fontMono } from "@/config/fonts";
import { PageTransition } from "@unithrift/design-system/react";

export const metadata: Metadata = {
  title: "UniThrift Kiosk",
  description: "UniThrift smart locker kiosk",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#040d14",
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
        )}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "dark" }}>
          <KioskConnectionGuard>
            <KioskIdleGuard>
              <main className="min-h-screen bg-gradient-to-b from-surface-bg-0 via-surface-bg-1 to-surface-bg-2 px-3 py-4 sm:px-4 md:px-8 md:py-6">
                <div className="mx-auto w-full max-w-[1700px]">
                  <PageTransition variant="kiosk">{children}</PageTransition>
                </div>
              </main>
            </KioskIdleGuard>
          </KioskConnectionGuard>
        </Providers>
      </body>
    </html>
  );
}
