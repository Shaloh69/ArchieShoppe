import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";
import { qaModeAttributes } from "@/lib/qa-mode";
import { KioskIdleGuard } from "@/components/unithrift/kiosk-idle-guard";
import { KioskConnectionGuard } from "@/components/unithrift/kiosk-connection-guard";
import { fontSans, fontDisplay, fontMono, fontTitle, fontText } from "@/config/fonts";
import { RouteTransition } from "./route-transition";
import { KioskFit } from "@/components/kiosk-fit/kiosk-fit";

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
      <head>
        {/* The CSS layer order, declared first so no stylesheet can set it. In the production build a component stylesheet's
            @layer components block came ahead of Tailwind's, which put components UNDER base: its reset (margin 0, padding 0)
            then beat every component's padding and margin (the kiosk lost its side gutters and its centring on the real
            screen while the dev server, where the order is right, looked correct). */}
        <style dangerouslySetInnerHTML={{ __html: "@layer properties, theme, base, components, utilities;" }} />
      </head>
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
        <KioskFit />
        <Providers themeProps={{ attribute: "class", defaultTheme: "light", forcedTheme: "light" }}>
          <KioskConnectionGuard>
            <KioskIdleGuard>
              {/* The frame is the route group's: app/(old)/layout.tsx keeps today's padded gradient for screens not yet
                  rebuilt, app/(rebuilt)/layout.tsx is the rebuilt full-screen frame. */}
              <RouteTransition>{children}</RouteTransition>
            </KioskIdleGuard>
          </KioskConnectionGuard>
        </Providers>
      </body>
    </html>
  );
}
