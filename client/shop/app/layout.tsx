import "@/styles/globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";
import { qaModeAttributes } from "@/lib/qa-mode";
import { fontSans, fontDisplay, fontMono, fontTitle, fontText } from "@/config/fonts";
import { ConnectionStatusBanner } from "@unithrift/design-system/react";
import { API_BASE } from "@/lib/api-client";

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
          fontTitle.variable,
          fontText.variable,
        )}
      >
        <Providers themeProps={{ attribute: "class", defaultTheme: "light" }}>
          <ConnectionStatusBanner apiBase={API_BASE} />
          {children}
        </Providers>
      </body>
    </html>
  );
}
