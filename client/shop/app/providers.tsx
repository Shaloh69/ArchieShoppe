"use client";

import type { ThemeProviderProps } from "next-themes";

import * as React from "react";
import { HeroUIProvider } from "@heroui/system";
import { ToastProvider } from "@heroui/toast";
import { MotionConfig } from "framer-motion";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { AuthProvider } from "@/contexts/auth-context";
import { toastMotionProps } from "@unithrift/design-system/react";

// NOTE: PageTransition deliberately does NOT live here. It needs to wrap only the
// route's own content, not the <ConnectionStatusBanner/> or <ToastProvider/> that sit
// beside {children} in layout.tsx — both are persistent chrome that shouldn't fade out
// and back in on every navigation. See app/route-transition.tsx.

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
              toastProps={{ motionProps: toastMotionProps }}
            />
          </AuthProvider>
        </NextThemesProvider>
      </HeroUIProvider>
    </MotionConfig>
  );
}
