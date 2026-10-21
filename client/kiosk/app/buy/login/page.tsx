"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";

import { useAuth } from "@/contexts/auth-context";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { HowItWorksOverlay } from "@/components/unithrift/how-it-works-overlay";

export default function KioskBuyLoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const onLogin = async () => {
    if (!identity.trim() || password.length < 6) {
      notifyError({
        title: "Login failed",
        description: "Provide valid credentials to continue.",
      });
      return;
    }

    setLoading(true);
    try {
      await login(identity.trim(), password);
      notifySuccess({
        title: "Kiosk login successful",
        description: "Welcome back. You can now browse available items.",
      });
      router.push("/buy/browse");
    } catch (e) {
      notifyError({
        title: "Login failed",
        description: (e as Error).message ?? "Check your email and password.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-2xl items-center">
      <Card className="w-full border border-border-subtle bg-surface-bg-2">
        <CardBody className="gap-4 p-8">
          <h1 className="text-3xl font-semibold text-text-1">Buy Something Now</h1>
          <p className="text-base text-text-3">
            Log in to browse and buy right here at the kiosk.{" "}
            <button
              className="focus-ring font-semibold text-brand-primary-600 underline-offset-2 hover:underline"
              type="button"
              onClick={() => setTutorialOpen(true)}
            >
              What's this?
            </button>
          </p>
          <Input
            classNames={{
              inputWrapper: "h-16 bg-surface-bg-3 border border-border-subtle",
            }}
            label="Email"
            labelPlacement="outside"
            placeholder="you@demo.uclm.edu.ph"
            size="lg"
            type="email"
            value={identity}
            onValueChange={setIdentity}
          />
          <Input
            classNames={{
              inputWrapper: "h-16 bg-surface-bg-3 border border-border-subtle",
            }}
            label="Password"
            labelPlacement="outside"
            placeholder="Password"
            size="lg"
            type="password"
            value={password}
            onValueChange={setPassword}
          />
          <div className="mt-2 grid gap-3 md:grid-cols-2">
            <Button
              className="h-16 text-lg bg-surface-bg-3 text-text-1 hover:bg-surface-bg-1"
              isDisabled={loading}
              onPress={() => router.push("/buy")}
            >
              Cancel
            </Button>
            <Button
              className="h-16 text-lg btn-cta"
              isLoading={loading}
              onPress={onLogin}
            >
              Login
            </Button>
          </div>
        </CardBody>
      </Card>

      <HowItWorksOverlay initialTrack="buy" isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </div>
  );
}
