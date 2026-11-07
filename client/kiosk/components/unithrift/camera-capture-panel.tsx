"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/button";
import { AnimatePresence, motion } from "framer-motion";

import { useCameraCapture } from "@/hooks/use-camera";
import { lockersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";

const DARK_THRESHOLD = 60; // 0-255 average luma
const COUNTDOWN_START = 3;

/**
 * Live camera preview + framing guide + capture, shared by /sell/place (PLACEMENT) and
 * /return (RETURN) — Phase 4 §4.3. Real-time feedback here is brightness only: a cheap
 * average-luma sample every 500ms via a hidden canvas. Full blur detection (the other
 * half of Analyzation.md §10's Quality Gate) needs either a Laplacian-variance pass per
 * frame or a WASM port and was deliberately scoped out rather than half-built — the
 * server-side Python pipeline still runs its real blur check on the uploaded frame either
 * way, this is only an instant, best-effort nudge before that round trip.
 */
export function CameraCapturePanel({
  slotId,
  code,
  captureType,
  onDone,
}: {
  slotId: string;
  code: string;
  captureType: "PLACEMENT" | "RETURN";
  onDone: (result: { skipped: boolean }) => void;
}) {
  const { startPreview, capture, ready, error } = useCameraCapture(slotId);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tooDark, setTooDark] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Phase 3 §3.4: "3…2…1…hold still" synced to the actual capture() call — one timer
  // drives both the on-screen number AND the real frame grab, so the moment the countdown
  // visually reaches zero IS the moment getUserMedia's current frame is drawn to canvas,
  // not a separately-scheduled capture that could drift a frame or two off from what the
  // user saw on screen.
  const [countdown, setCountdown] = useState<number | null>(null);
  // 2026-11-08: no browser camera (the kiosk display's plain-http origin blocks it) -> the kiosk PC's camera_server takes the
  // photo from the slot's USB camera (POST .../kiosk-capture/locker-camera). lockerFailed: that answered 503 as well.
  const [lockerFailed, setLockerFailed] = useState(false);
  const lockerMode = Boolean(error) && !lockerFailed;

  useEffect(() => {
    if (videoRef.current) startPreview(videoRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start once on mount
  }, []);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current ?? document.createElement("canvas");
    canvasRef.current = canvas;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) return;
      canvas.width = 64;
      canvas.height = 64;
      ctx.drawImage(video, 0, 0, 64, 64);
      const { data } = ctx.getImageData(0, 0, 64, 64);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) {
        sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avg = sum / (data.length / 4);
      setTooDark(avg < DARK_THRESHOLD);
    }, 500);

    return () => window.clearInterval(interval);
  }, [ready]);

  // The single timer mentioned above: counts down once per second, and the tick that
  // would take it to 0 fires the real capture instead of ever rendering "0".
  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      onCapture();
      return;
    }
    const t = window.setTimeout(() => {
      setCountdown((c) => (c === null ? null : c - 1));
    }, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onCapture is stable enough for this tick loop; re-running it on every render would restart the countdown
  }, [countdown]);

  const startCountdown = () => {
    if (countdown !== null || submitting) return;
    setCountdown(COUNTDOWN_START);
  };

  const onCapture = async () => {
    if (lockerMode) {
      setSubmitting(true);
      try {
        await lockersApi.kioskCaptureLockerCamera(slotId, { captureType, code });
        onDone({ skipped: false });
      } catch (e) {
        if ((e as { status?: number }).status === 503) setLockerFailed(true);
        else notifyError({ title: "Upload failed", description: (e as Error).message });
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const blob = await capture();
    if (!blob) {
      notifyError({
        title: "Capture failed",
        description: "Camera isn't ready yet — try again.",
      });
      return;
    }
    setSubmitting(true);
    try {
      await lockersApi.kioskCapture(slotId, { image: blob, captureType, code });
      onDone({ skipped: false });
    } catch (e) {
      notifyError({ title: "Upload failed", description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Phase 5B §5B.7 (template: design/templates/kiosk-sell-place.png, "kiosk camera scan"):
          the viewfinder fills the panel instead of a 512px box on a 1080px-wide screen, and
          corner brackets replace the dashed outline. */}
      <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-3xl border border-border-subtle bg-black">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- live self-view, no audio track */}
        <video
          autoPlay
          className="h-full w-full object-cover"
          muted
          playsInline
          ref={videoRef}
        />
        {/* Framing guide */}
        <div aria-hidden className="pointer-events-none absolute inset-8">
          <span className="absolute left-0 top-0 h-16 w-16 rounded-tl-2xl border-l-[6px] border-t-[6px] border-white/85" />
          <span className="absolute right-0 top-0 h-16 w-16 rounded-tr-2xl border-r-[6px] border-t-[6px] border-white/85" />
          <span className="absolute bottom-0 left-0 h-16 w-16 rounded-bl-2xl border-b-[6px] border-l-[6px] border-white/85" />
          <span className="absolute bottom-0 right-0 h-16 w-16 rounded-br-2xl border-b-[6px] border-r-[6px] border-white/85" />
        </div>
        <AnimatePresence>
          {countdown !== null && (
            <motion.div
              key={countdown}
              animate={{ scale: 1, opacity: 1 }}
              aria-live="assertive"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/30"
              exit={{ scale: 1.3, opacity: 0 }}
              initial={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <span className="text-8xl font-bold text-white drop-shadow-lg">
                {countdown}
              </span>
              {countdown === 1 && (
                <span className="text-xl font-semibold text-white drop-shadow">
                  Hold still…
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        {ready && tooDark && (
          <div className="absolute inset-x-0 bottom-0 bg-status-warning-600/90 py-3 text-center text-lg font-semibold text-white">
            Too dark — move to better lighting
          </div>
        )}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-lg text-white/80">
            Starting camera…
          </div>
        )}
        {lockerMode && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-2xl text-white/85" data-cam-locker="">
            The locker&rsquo;s own camera takes this photo
          </div>
        )}
        {error && lockerFailed && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-bg-2 p-6 text-center text-lg text-status-danger-600">
            Camera unavailable: {error}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Button
          className="h-20 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
          isDisabled={submitting || countdown !== null}
          onPress={() => onDone({ skipped: true })}
        >
          Skip photo
        </Button>
        <Button
          className="h-20 btn-cta text-xl font-semibold"
          isDisabled={!(ready || lockerMode) || submitting || countdown !== null}
          isLoading={submitting}
          onPress={startCountdown}
        >
          {countdown !== null ? `Capturing in ${countdown}…` : "Capture"}
        </Button>
      </div>
    </div>
  );
}
