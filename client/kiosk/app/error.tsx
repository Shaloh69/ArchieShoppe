"use client";

import { useEffect } from "react";
import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";

function isChunkError(error: Error) {
  return (
    error.name === "ChunkLoadError" ||
    error.message?.includes("Loading chunk") ||
    error.message?.includes("Failed to fetch dynamically imported module")
  );
}

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const chunkError = isChunkError(error);

  useEffect(() => {
    console.error(error);
    if (chunkError) {
      const reloaded = sessionStorage.getItem("chunk_reload");
      if (!reloaded) {
        sessionStorage.setItem("chunk_reload", "1");
        window.location.assign(window.location.href);
      }
    } else {
      sessionStorage.removeItem("chunk_reload");
    }
  }, [error, chunkError]);

  function handleRetry() {
    if (chunkError) {
      sessionStorage.removeItem("chunk_reload");
      window.location.assign(window.location.href);
    } else {
      reset();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-bg-0 p-6">
      <Card className="max-w-lg border border-status-danger-600/60 bg-surface-bg-2">
        <CardBody className="space-y-5 p-10 text-center">
          <p className="text-6xl">{chunkError ? "🔄" : "🧰"}</p>
          <h2 className="text-3xl font-bold text-text-1">
            {chunkError ? "New version available" : "Something went wrong"}
          </h2>
          <p className="text-lg text-text-2">
            {chunkError
              ? "Reload to get the latest version."
              : "No money moved. Let's start fresh."}
          </p>
          <div className="flex flex-col gap-3 pt-1">
            <Button
              className="focus-ring btn-cta h-16 w-full text-lg"
              onPress={handleRetry}
            >
              {chunkError ? "Reload page" : "Retry"}
            </Button>
            {!chunkError && (
              <Button
                as={NextLink}
                href="/welcome"
                variant="bordered"
                className="focus-ring h-16 w-full border-border-strong text-lg text-text-2"
              >
                Back to start
              </Button>
            )}
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
