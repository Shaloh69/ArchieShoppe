"use client";

// Reference: design/references/pages/shop-error/ and shop-not-found/
// Previews of the rebuilt 404 and error pages (the real ones are app/not-found.tsx and app/error.tsx). ?view=error|update|not-found.

import { useSearchParams } from "next/navigation";

import { ShopError, ShopNotFound } from "@/components/shop-error/shop-error";

export default function ShopErrorHarness() {
  const view = useSearchParams().get("view") ?? "not-found";
  const err = Object.assign(new Error("Cannot read properties of undefined (reading 'title')"), { digest: "3817264509" });
  const stale = Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" });
  return (
    <div data-harness-ready="">
      {view === "not-found" && <ShopNotFound path="/item/old-listing/edit" />}
      {view === "error" && <ShopError error={err} reset={() => {}} />}
      {view === "update" && <ShopError error={stale} reset={() => {}} />}
    </div>
  );
}
