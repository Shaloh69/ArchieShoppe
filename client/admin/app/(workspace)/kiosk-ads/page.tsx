"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@heroui/button";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Chip } from "@heroui/chip";
import { Input, Textarea } from "@heroui/input";
import { Select, SelectItem } from "@heroui/select";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";
import { Switch } from "@heroui/switch";

import {
  kioskAdSlidesApi,
  type ApiKioskAdSlide,
  type KioskAdSlideInput,
} from "@/lib/api-client";
import { notifySuccess, notifyError } from "@/lib/unithrift-toast";

const KIND_LABEL: Record<ApiKioskAdSlide["kind"], string> = {
  HOW_IT_WORKS: "How it works (3 steps)",
  RECENT_ITEMS: "Recently listed items (live data)",
  SAFETY: "Campus safety message",
  QR: "QR code to the shop",
};

interface HowItWorksStep {
  n: string;
  title: string;
  body: string;
}

// Local editable view of one slide — flattens the kind-specific `content` JSON into
// plain fields so each kind gets a friendly editor instead of a raw JSON textarea.
interface SlideEdit {
  heading: string;
  order: string;
  durationSec: string;
  active: boolean;
  steps: HowItWorksStep[]; // HOW_IT_WORKS
  safetyTitle: string; // SAFETY
  safetyBody: string; // SAFETY
  qrCaption: string; // QR
  recentLimit: string; // RECENT_ITEMS
}

function toEdit(slide: ApiKioskAdSlide): SlideEdit {
  const c = slide.content ?? {};
  return {
    heading: slide.heading,
    order: String(slide.order),
    durationSec: String(Math.round(slide.durationMs / 1000)),
    active: slide.active,
    steps: Array.isArray(c.steps)
      ? (c.steps as HowItWorksStep[])
      : [
          { n: "1", title: "", body: "" },
          { n: "2", title: "", body: "" },
          { n: "3", title: "", body: "" },
        ],
    safetyTitle: (c.title as string) ?? "",
    safetyBody: (c.body as string) ?? "",
    qrCaption: (c.caption as string) ?? "",
    recentLimit: c.limit !== undefined ? String(c.limit) : "4",
  };
}

function toContent(kind: ApiKioskAdSlide["kind"], edit: SlideEdit): Record<string, unknown> | null {
  switch (kind) {
    case "HOW_IT_WORKS":
      return { steps: edit.steps };
    case "SAFETY":
      return { title: edit.safetyTitle, body: edit.safetyBody };
    case "QR":
      return { caption: edit.qrCaption };
    case "RECENT_ITEMS":
      return { limit: Number(edit.recentLimit) || 4 };
  }
}

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, delay: i * 0.06, ease: [0.25, 0.1, 0.25, 1] },
  }),
};

export default function KioskAdsPage() {
  const [slides, setSlides] = useState<ApiKioskAdSlide[]>([]);
  const [edits, setEdits] = useState<Record<string, SlideEdit>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [newKind, setNewKind] = useState<ApiKioskAdSlide["kind"]>("HOW_IT_WORKS");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { slides: rows } = await kioskAdSlidesApi.all();
      setSlides(rows);
      const e: Record<string, SlideEdit> = {};
      rows.forEach((s) => (e[s.id] = toEdit(s)));
      setEdits(e);
    } catch {
      // non-blocking
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function setEdit(id: string, patch: Partial<SlideEdit>) {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  }

  async function save(slide: ApiKioskAdSlide) {
    const edit = edits[slide.id];
    if (!edit) return;
    setSavingId(slide.id);
    try {
      const order = parseInt(edit.order, 10);
      const durationMs = Math.round((parseFloat(edit.durationSec) || 16) * 1000);
      const payload: KioskAdSlideInput = {
        heading: edit.heading,
        order: isNaN(order) ? slide.order : order,
        durationMs,
        active: edit.active,
        content: toContent(slide.kind, edit),
      };
      const { slide: updated } = await kioskAdSlidesApi.update(slide.id, payload);
      setSlides((prev) => prev.map((s) => (s.id === slide.id ? updated : s)));
      notifySuccess({ title: "Slide saved", description: `"${edit.heading}" updated.` });
    } catch (e: unknown) {
      notifyError({ title: "Save failed", description: (e as Error).message });
    } finally {
      setSavingId(null);
    }
  }

  async function setActive(slideId: string, active: boolean) {
    try {
      const { slide: updated } = await kioskAdSlidesApi.update(slideId, { active });
      setSlides((prev) => prev.map((s) => (s.id === slideId ? updated : s)));
      setEdit(slideId, { active: updated.active });
    } catch (e: unknown) {
      notifyError({ title: "Update failed", description: (e as Error).message });
    }
  }

  async function remove(slide: ApiKioskAdSlide) {
    if (!window.confirm(`Remove "${slide.heading}" from the attract loop?`)) return;
    try {
      await kioskAdSlidesApi.remove(slide.id);
      setSlides((prev) => prev.filter((s) => s.id !== slide.id));
      notifySuccess({ title: "Slide removed", description: `"${slide.heading}" deleted.` });
    } catch (e: unknown) {
      notifyError({ title: "Delete failed", description: (e as Error).message });
    }
  }

  async function addSlide() {
    setCreating(true);
    try {
      const maxOrder = slides.reduce((m, s) => Math.max(m, s.order), -1);
      const defaults: Record<ApiKioskAdSlide["kind"], { heading: string; content: Record<string, unknown> }> = {
        HOW_IT_WORKS: {
          heading: "How UniThrift Works",
          content: { steps: [{ n: "1", title: "", body: "" }, { n: "2", title: "", body: "" }, { n: "3", title: "", body: "" }] },
        },
        RECENT_ITEMS: { heading: "Recently Listed on Campus", content: { limit: 4 } },
        SAFETY: { heading: "Built for Campus Safety", content: { title: "", body: "" } },
        QR: { heading: "Browse From Your Phone", content: { caption: "" } },
      };
      const d = defaults[newKind];
      const { slide } = await kioskAdSlidesApi.create({
        kind: newKind,
        heading: d.heading,
        order: maxOrder + 1,
        active: true,
        durationMs: 16000,
        content: d.content,
      });
      setSlides((prev) => [...prev, slide]);
      setEdits((prev) => ({ ...prev, [slide.id]: toEdit(slide) }));
      notifySuccess({ title: "Slide added", description: `"${slide.heading}" added to the attract loop.` });
    } catch (e: unknown) {
      notifyError({ title: "Create failed", description: (e as Error).message });
    } finally {
      setCreating(false);
    }
  }

  const sorted = [...slides].sort((a, b) => a.order - b.order);
  // Saved state, not unsaved edits: what the kiosk will actually play.
  const activeCount = slides.filter((s) => s.active).length;
  const loopSeconds = Math.round(
    slides.filter((s) => s.active).reduce((sum, s) => sum + s.durationMs, 0) / 1000,
  );

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
        <h1 className="text-2xl font-semibold text-text-1">Kiosk Attract Loop</h1>
        <p className="text-sm text-text-3">
          Content shown on the kiosk&apos;s idle/attract screen (Phase 4 §4.2). Recently-listed
          items always pull live data; the QR code always links to the real shop URL — only
          the copy, ordering, timing and which slides are active are editable here.
        </p>
      </motion.div>

      <div className="flex flex-wrap items-end gap-2">
        <Select
          className="w-64"
          label="New slide type"
          selectedKeys={[newKind]}
          size="sm"
          onSelectionChange={(keys) => {
            const v = Array.from(keys as Set<string>)[0] as ApiKioskAdSlide["kind"] | undefined;
            if (v) setNewKind(v);
          }}
          classNames={{ trigger: "bg-surface-bg-1 border border-border-subtle" }}
        >
          {(Object.keys(KIND_LABEL) as ApiKioskAdSlide["kind"][]).map((k) => (
            <SelectItem key={k} textValue={KIND_LABEL[k]}>
              {KIND_LABEL[k]}
            </SelectItem>
          ))}
        </Select>
        <Button className="btn-brand" isLoading={creating} onPress={addSlide}>
          + Add slide
        </Button>
        {slides.length > 0 ? (
          <p className="ml-auto rounded-full border border-border-subtle bg-surface-bg-1 px-4 py-2 text-sm text-text-2">
            <span className="font-semibold text-text-1">{activeCount}</span> of {slides.length} slides
            active · the loop runs{" "}
            <span className="font-semibold text-text-1">{loopSeconds}s</span>
          </p>
        ) : null}
      </div>

      {loading ? (
        <LoadingStage label="Loading slides…">
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        </LoadingStage>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-text-3">No slides configured — the kiosk will fall back to its built-in defaults.</p>
      ) : (
        <div className="space-y-4">
          {sorted.map((slide, i) => {
            const edit = edits[slide.id];
            if (!edit) return null;
            return (
              <motion.div key={slide.id} custom={i} variants={cardVariants} initial="hidden" animate="visible">
                <Card className="panel-surface">
                  <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5">
                    <div className="flex items-center gap-2">
                      <Chip size="sm" className="bg-brand-primary-100 text-brand-primary-800">
                        {KIND_LABEL[slide.kind]}
                      </Chip>
                      {!slide.active && (
                        <Chip size="sm" className="bg-surface-bg-3 text-text-3">Hidden</Chip>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch
                        isSelected={edit.active}
                        size="sm"
                        onValueChange={(v) => {
                          setEdit(slide.id, { active: v });
                          setActive(slide.id, v);
                        }}
                      >
                        Active
                      </Switch>
                      <Button
                        className="text-status-danger-600"
                        size="sm"
                        variant="light"
                        onPress={() => remove(slide)}
                      >
                        Delete
                      </Button>
                    </div>
                  </CardHeader>
                  <CardBody className="grid gap-5 px-5 pb-5 xl:grid-cols-[minmax(0,1fr)_9rem]">
                    <div className="min-w-0 space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Heading"
                        size="sm"
                        className="sm:col-span-1"
                        value={edit.heading}
                        onValueChange={(v) => setEdit(slide.id, { heading: v })}
                        classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                      />
                      <Input
                        label="Order"
                        size="sm"
                        type="number"
                        value={edit.order}
                        onValueChange={(v) => setEdit(slide.id, { order: v })}
                        classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                      />
                      <Input
                        label="Duration (seconds)"
                        size="sm"
                        type="number"
                        min={1}
                        value={edit.durationSec}
                        onValueChange={(v) => setEdit(slide.id, { durationSec: v })}
                        classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                      />
                    </div>

                    {slide.kind === "HOW_IT_WORKS" && (
                      <div className="grid gap-3 md:grid-cols-3">
                        {edit.steps.map((step, idx) => (
                          <div key={idx} className="space-y-2 rounded-lg border border-border-subtle bg-surface-bg-1 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-text-3">Step {step.n}</p>
                            <Input
                              label="Title"
                              size="sm"
                              value={step.title}
                              onValueChange={(v) => {
                                const steps = edit.steps.map((s, i2) => (i2 === idx ? { ...s, title: v } : s));
                                setEdit(slide.id, { steps });
                              }}
                              classNames={{ inputWrapper: "bg-surface-bg-0 border border-border-subtle" }}
                            />
                            <Textarea
                              label="Body"
                              minRows={2}
                              size="sm"
                              value={step.body}
                              onValueChange={(v) => {
                                const steps = edit.steps.map((s, i2) => (i2 === idx ? { ...s, body: v } : s));
                                setEdit(slide.id, { steps });
                              }}
                              classNames={{ inputWrapper: "bg-surface-bg-0 border border-border-subtle" }}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {slide.kind === "SAFETY" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Headline"
                          size="sm"
                          value={edit.safetyTitle}
                          onValueChange={(v) => setEdit(slide.id, { safetyTitle: v })}
                          classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                        />
                        <Textarea
                          label="Body"
                          minRows={2}
                          size="sm"
                          value={edit.safetyBody}
                          onValueChange={(v) => setEdit(slide.id, { safetyBody: v })}
                          classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                        />
                      </div>
                    )}

                    {slide.kind === "QR" && (
                      <Textarea
                        label="Caption (under the QR code)"
                        minRows={2}
                        size="sm"
                        value={edit.qrCaption}
                        onValueChange={(v) => setEdit(slide.id, { qrCaption: v })}
                        classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                      />
                    )}

                    {slide.kind === "RECENT_ITEMS" && (
                      <Input
                        className="max-w-xs"
                        label="Items to show (newest first, real data)"
                        size="sm"
                        type="number"
                        min={1}
                        max={8}
                        value={edit.recentLimit}
                        onValueChange={(v) => setEdit(slide.id, { recentLimit: v })}
                        classNames={{ inputWrapper: "bg-surface-bg-1 border border-border-subtle" }}
                      />
                    )}

                    <div className="flex justify-end">
                      <Button className="btn-brand" isLoading={savingId === slide.id} size="sm" onPress={() => save(slide)}>
                        Save
                      </Button>
                    </div>
                    </div>
                    <SlidePreview edit={edit} kind={slide.kind} position={i + 1} />
                  </CardBody>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Phase 5B §5B.7. Template: design/templates/admin-kiosk-ads.png (Dribbble "digital
 * signage cms": the content shown on a portrait screen). A schematic of the kiosk's
 * portrait idle screen, redrawn from the unsaved fields as you type, so an admin sees
 * roughly what a slide will say before saving. Not a pixel render of /welcome.
 */
function SlidePreview({
  kind,
  edit,
  position,
}: {
  kind: ApiKioskAdSlide["kind"];
  edit: SlideEdit;
  position: number;
}) {
  return (
    <figure className="mx-auto w-36 xl:mx-0">
      <div
        aria-hidden
        className={`relative flex aspect-[9/16] flex-col overflow-hidden rounded-2xl border-4 border-text-1 bg-gradient-to-b from-surface-bg-0 to-surface-bg-3 px-2.5 pb-3 pt-4 shadow-sm ${
          edit.active ? "" : "opacity-50 grayscale"
        }`}
      >
        <p className="truncate text-center text-[9px] font-semibold uppercase tracking-[0.14em] text-brand-primary-700">
          {edit.heading || "Heading"}
        </p>
        <div className="mt-2 flex flex-1 flex-col justify-center gap-1.5">
          {kind === "HOW_IT_WORKS" &&
            edit.steps.map((step) => (
              <div key={step.n} className="rounded-md border border-border-subtle bg-surface-bg-1 p-1.5 text-center">
                <span className="mx-auto flex h-3.5 w-3.5 items-center justify-center rounded-full bg-brand-primary-700 text-[7px] font-bold text-white">
                  {step.n}
                </span>
                <p className="mt-0.5 line-clamp-2 text-[8px] font-semibold leading-tight text-text-1">
                  {step.title || "Step title"}
                </p>
              </div>
            ))}
          {kind === "RECENT_ITEMS" && (
            <div className="grid grid-cols-2 gap-1.5">
              {Array.from({ length: Math.min(Math.max(parseInt(edit.recentLimit, 10) || 0, 1), 8) }, (_, n) => (
                <div key={n} className="aspect-square rounded-md bg-gradient-to-br from-brand-primary-300 to-brand-primary-500" />
              ))}
            </div>
          )}
          {kind === "SAFETY" && (
            <div className="text-center">
              <p className="line-clamp-3 text-[11px] font-bold leading-tight text-text-1">
                {edit.safetyTitle || "Headline"}
              </p>
              <p className="mt-1 line-clamp-5 text-[8px] leading-snug text-text-2">{edit.safetyBody}</p>
            </div>
          )}
          {kind === "QR" && (
            <div className="flex flex-col items-center gap-1.5">
              <div className="grid h-16 w-16 grid-cols-4 gap-0.5 rounded-md bg-surface-bg-1 p-1.5">
                {[1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1].map((on, n) => (
                  <span key={n} className={on ? "rounded-[1px] bg-text-1" : ""} />
                ))}
              </div>
              <p className="line-clamp-3 text-center text-[8px] leading-snug text-text-2">{edit.qrCaption}</p>
            </div>
          )}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1">
          <span className="h-3 rounded-sm bg-brand-action-700" />
          <span className="h-3 rounded-sm bg-brand-action-700" />
        </div>
      </div>
      <figcaption className="mt-2 text-center text-xs text-text-3">
        Slide {position} · {edit.durationSec || "?"}s{edit.active ? "" : " · hidden"}
      </figcaption>
    </figure>
  );
}
