"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/button";

import { useCameraCapture } from "@/hooks/use-camera";
import { lockersApi } from "@/lib/api-client";
import { notifyError } from "@/lib/unithrift-toast";

const DARK_THRESHOLD = 60; // 0-255 average luma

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

  const onCapture = async () => {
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
      <div className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-2xl border border-border-subtle bg-black">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- live self-view, no audio track */}
        <video
          autoPlay
          className="h-full w-full object-cover"
          muted
          playsInline
          ref={videoRef}
        />
        {/* Framing guide */}
        <div className="pointer-events-none absolute inset-6 rounded-xl border-4 border-dashed border-white/70" />
        {ready && tooDark && (
          <div className="absolute inset-x-0 bottom-0 bg-status-warning-600/90 py-2 text-center text-sm font-semibold text-white">
            Too dark — move to better lighting
          </div>
        )}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
            Starting camera…
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-bg-2 p-4 text-center text-sm text-status-danger-600">
            Camera unavailable: {error}
          </div>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Button
          className="h-16 bg-surface-bg-3 text-lg text-text-1 hover:bg-surface-bg-4"
          isDisabled={submitting}
          onPress={() => onDone({ skipped: true })}
        >
          Skip photo
        </Button>
        <Button
          className="h-16 btn-cta text-lg"
          isDisabled={!ready || submitting}
          isLoading={submitting}
          onPress={onCapture}
        >
          Capture
        </Button>
      </div>
    </div>
  );
}
