"use client";

import type { ThemeProviderProps } from "next-themes";

import * as React from "react";
import { HeroUIProvider } from "@heroui/system";
import { ToastProvider } from "@heroui/toast";
import { MotionConfig } from "framer-motion";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { AuthProvider } from "@/contexts/auth-context";
import { toastMotionProps, TOAST_TIMEOUT } from "@unithrift/design-system/react";

export interface ProvidersProps {
  children: React.ReactNode;
  themeProps?: ThemeProviderProps;
}

declare module "@react-types/shared" {
  interface RouterConfig {
    routerOptions: NonNullable<
      Parameters<ReturnType<typeof useRouter>["push"]>[1]
    >;
  }
}

export function Providers({ children, themeProps }: ProvidersProps) {
  const router = useRouter();

  return (
    <MotionConfig reducedMotion="user">
      <HeroUIProvider navigate={router.push}>
        <NextThemesProvider {...themeProps}>
          <AuthProvider>
            {children}
            <ToastProvider
              maxVisibleToasts={4}
              placement="top-right"
              toastProps={{
                variant: "flat",
                motionProps: toastMotionProps,
                shouldShowTimeoutProgress: true,
                timeout: TOAST_TIMEOUT.default,
              }}
            />
          </AuthProvider>
        </NextThemesProvider>
      </HeroUIProvider>
    </MotionConfig>
  );
}
