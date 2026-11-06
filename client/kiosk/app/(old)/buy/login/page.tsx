"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";

import { useAuth } from "@/contexts/auth-context";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { HowItWorksOverlay } from "@/components/unithrift/how-it-works-overlay";
import { KioskScreenHeader, KioskSteps } from "@/components/unithrift/kiosk-screen-header";
import { BUY_STEPS } from "@/components/unithrift/kiosk-task-screens";

// Phase 5B §5B.7: kiosk-sized fields and labels; HeroUI's defaults are ~14px labels.
// Template: design/templates/kiosk-buy-login.png.
const FIELD = {
  label: "text-lg font-semibold text-text-1",
  inputWrapper: "h-20 bg-surface-bg-1 border border-border-subtle",
  input: "text-xl placeholder:text-text-4",
};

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
    <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-4xl flex-col justify-center px-2 py-8">
      <KioskScreenHeader
        description={
          <>
            Log in to browse and buy right here at the kiosk.{" "}
            <button
              className="focus-ring font-semibold text-brand-primary-700 underline underline-offset-4"
              type="button"
              onClick={() => setTutorialOpen(true)}
            >
              What's this?
            </button>
          </>
        }
        eyebrow="Buy now"
        title="Buy Something Now"
      />

      <KioskSteps steps={BUY_STEPS} />

      <section className="mx-auto mt-10 w-full max-w-3xl space-y-8 rounded-[2rem] border border-border-subtle bg-surface-bg-2/95 p-8 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        <Input
          classNames={FIELD}
          label="Email"
          labelPlacement="outside-top"
          placeholder="you@demo.uclm.edu.ph"
          size="lg"
          type="email"
          value={identity}
          onValueChange={setIdentity}
        />
        <Input
          classNames={FIELD}
          label="Password"
          labelPlacement="outside-top"
          placeholder="Password"
          size="lg"
          type="password"
          value={password}
          onValueChange={setPassword}
        />
        <div className="grid grid-cols-2 gap-4 pt-2">
          <Button
            className="h-20 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
            isDisabled={loading}
            onPress={() => router.push("/buy")}
          >
            Cancel
          </Button>
          <Button
            className="h-20 btn-cta text-xl font-semibold"
            isLoading={loading}
            onPress={onLogin}
          >
            Login
          </Button>
        </div>
      </section>

      <HowItWorksOverlay initialTrack="buy" isOpen={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </div>
  );
}
