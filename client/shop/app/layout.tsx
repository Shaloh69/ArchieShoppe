import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";
import { qaModeAttributes } from "@/lib/qa-mode";
import { fontSans, fontDisplay, fontMono } from "@/config/fonts";
import { ConnectionStatusBanner } from "@/components/unithrift/connection-status-banner";
import { PageTransition } from "@unithrift/design-system/react";

export const metadata: Metadata = {
  title: "UniThrift Shop",
  description: "Buy and sell second-hand items at UCLM",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#ee4d2d",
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
    <html suppressHydrationWarning lang="en" {...qaModeAttributes}>
      <head />
      <body
        className={clsx(
          "min-h-screen bg-surface-bg-0 text-text-1 font-sans antialiased",
          fontSans.variable,
          fontDisplay.variable,
          fontMono.variable,
        )}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "light" }}>
          <ConnectionStatusBanner />
          <PageTransition>{children}</PageTransition>
        </Providers>
      </body>
    </html>
  );
}
