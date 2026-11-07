"use client";

// Reference: design/references/components/camera-capture/ (Material ML Kit guidelines: a bracketed frame on the live feed,
// one short instruction in a pill at the bottom edge, controls at the edges so the middle is the subject alone).
//
// The kiosk photographs an item in its locker: on drop-off (PLACEMENT, the reference buyers see and a return is compared with)
// and on a return (RETURN). The camera itself is hooks/use-camera.ts (the slot's own USB camera, unchanged). The student
// presses Take photo and a 3-2-1 countdown lets them step back; the frame goes to POST /api/lockers/:slot/kiosk-capture,
// where the CV pipeline checks it. No camera never blocks a drop-off: "Continue without a photo". The countdown's motion (each
// number, its ring, the shutter flash): design/references/motion/capture-countdown/ (camera-capture.css).
//
// Locker camera (2026-11-08): when the kiosk browser cannot open a camera (the kiosk display's plain-http origin blocks it),
// the "locker" state keeps Take photo and its countdown, and the frame is taken by the kiosk PC's camera_server from the
// slot's own USB camera (POST /api/lockers/:slot/kiosk-capture/locker-camera, EngiRent's approach). Only when that fails too
// (503) does the student see "unavailable" and "Continue without a photo". docs/decisions/kiosk-locker-camera-capture.md.

import { useEffect, useRef, useState } from "react";

import { useCameraCapture } from "@/hooks/use-camera";
import { lockersApi } from "@/lib/api-client";

import "./camera-capture.css";

const COUNTDOWN = 3;
const DARK = 40; // mean luma 0-255 on a 64 px sample: below it the tooltip asks for light

export type CaptureState = "starting" | "live" | "locker" | "countdown" | "uploading" | "done" | "unavailable" | "failed";

export interface CameraCaptureProps {
  slotId: string;
  code: string;
  captureType: "PLACEMENT" | "RETURN";
  onDone: (result: { skipped: boolean }) => void;
  /** Harness only: hold a state for its capture. */
  forceState?: CaptureState;
  countdownFrom?: number;
}

export function CameraCapture({ slotId, code, captureType, onDone, forceState, countdownFrom = COUNTDOWN }: CameraCaptureProps) {
  const { startPreview, capture, ready, error } = useCameraCapture(slotId);
  const video = useRef<HTMLVideoElement | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "done" | "failed">("idle");
  const [message, setMessage] = useState("");
  const [dark, setDark] = useState(false);
  // The locker camera answered 503 (service offline, camera failed): nothing left to take the photo with.
  const [lockerFailed, setLockerFailed] = useState(false);
  const lockerMode = Boolean(error) && !lockerFailed;

  useEffect(() => {
    if (video.current && !forceState) startPreview(video.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Best-effort "too dark" nudge; the server's own check decides.
  useEffect(() => {
    if (!ready) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const t = window.setInterval(() => {
      const v = video.current;
      if (!ctx || !v || v.videoWidth === 0) return;
      canvas.width = canvas.height = 64;
      ctx.drawImage(v, 0, 0, 64, 64);
      const { data } = ctx.getImageData(0, 0, 64, 64);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      setDark(sum / (data.length / 4) < DARK);
    }, 500);
    return () => window.clearInterval(t);
  }, [ready]);

  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      setCount(null);
      void shoot();
      return;
    }
    const t = window.setTimeout(() => setCount((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const shoot = async () => {
    if (lockerMode) {
      setPhase("uploading");
      try {
        await lockersApi.kioskCaptureLockerCamera(slotId, { captureType, code });
        setPhase("done");
        onDone({ skipped: false });
      } catch (e) {
        if ((e as { status?: number }).status === 503) {
          setPhase("idle");
          setLockerFailed(true);
        } else {
          setPhase("failed");
          setMessage((e as Error).message);
        }
      }
      return;
    }
    const blob = await capture();
    if (!blob) {
      setPhase("failed");
      setMessage("The camera did not give a picture. Try again.");
      return;
    }
    setPhase("uploading");
    try {
      await lockersApi.kioskCapture(slotId, { image: blob, captureType, code });
      setPhase("done");
      onDone({ skipped: false });
    } catch (e) {
      setPhase("failed");
      setMessage((e as Error).message);
    }
  };

  const state: CaptureState =
    forceState ??
    (error && lockerFailed
      ? "unavailable"
      : phase === "failed"
        ? "failed"
        : phase === "done"
          ? "done"
          : phase === "uploading"
            ? "uploading"
            : count !== null
              ? "countdown"
              : lockerMode
                ? "locker"
                : ready
                  ? "live"
                  : "starting");
  const tip =
    state === "starting"
      ? "Opening the locker camera…"
      : state === "countdown"
        ? "Step back from the door"
        : state === "uploading"
          ? lockerMode
            ? "The locker camera is taking the photo…"
            : "Saving the photo…"
          : dark
            ? "It is dark in there: keep the door wide open"
            : captureType === "RETURN"
              ? "Put the item back in the middle of the locker"
              : "Put the item in the middle of the locker";

  return (
    <section className="cam" data-capture={state} aria-label="Locker camera">
      <div className="cam-view">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption -- live view, no audio */}
        <video ref={video} className="cam-video" autoPlay muted playsInline data-cam-video="" />
        {state !== "unavailable" && (
          <>
            <span className="cam-frame" aria-hidden>
              <span className="cam-corner cam-tl" />
              <span className="cam-corner cam-tr" />
              <span className="cam-corner cam-bl" />
              <span className="cam-corner cam-br" />
            </span>
            <span className="cam-slot type-body font-semibold" data-cam-slot="">
              Locker {slotId}
            </span>
            {/* Only 3, 2, 1 are drawn: at 0 the shutter fires on the next effect, and a "0" flashed for one frame before it
                (found by motion/capture-countdown's works spec, 2026-11-06). */}
            {state === "countdown" && (forceState ? countdownFrom : count) !== 0 && (
              // Keyed by the number so each one plays its entrance and its ring (motion/capture-countdown).
              <span key={forceState ? countdownFrom : count} className="cam-count" aria-live="assertive" data-cam-count={forceState ? countdownFrom : count}>
                <svg className="cam-count-ring" viewBox="0 0 200 200" aria-hidden>
                  <circle cx="100" cy="100" r="94" />
                </svg>
                {forceState ? countdownFrom : count}
              </span>
            )}
            {state === "locker" && (
              <p className="cam-locker type-title-3" data-cam-locker="">
                The locker&rsquo;s own camera takes this photo
              </p>
            )}
            {state === "uploading" && <span className="cam-flash" aria-hidden data-cam-flash="" />}
            <span className="cam-tip type-body-lg" role="status" data-cam-tip="">
              {tip}
            </span>
          </>
        )}
        {state === "unavailable" && (
          <div className="cam-unavailable" role="status">
            <p className="type-title-3">The locker camera is not working</p>
            <p className="type-body-lg">You can finish without a photo; an attendant can take it later.</p>
          </div>
        )}
      </div>

      {state === "failed" && (
        <p className="cam-error type-body-lg" role="alert" data-cam-error="">
          {message || "The photo was not saved."}
        </p>
      )}

      <div className="cam-actions">
        {state === "unavailable" ? (
          <button type="button" className="cam-button cam-primary" data-cam-skip="" onClick={() => onDone({ skipped: true })}>
            Continue without a photo
          </button>
        ) : (
          <button
            type="button"
            className="cam-button cam-primary"
            data-cam-shoot=""
            disabled={state !== "live" && state !== "locker" && state !== "failed"}
            onClick={() => {
              setPhase("idle");
              setMessage("");
              setCount(countdownFrom);
            }}
          >
            {state === "failed" ? "Try again" : state === "uploading" ? "Saving…" : "Take photo"}
          </button>
        )}
      </div>
    </section>
  );
}
