"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
} from "@heroui/drawer";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";

import { StatusChip } from "@/components/unithrift/status-chip";
import { useAdminWs } from "@/hooks/use-ws";
import {
  lockersApi,
  reportsApi,
  type ApiLockerReport,
  type ApiLockerSlot,
} from "@/lib/api-client";
import { shortDateTime } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

export default function AdminLockersPage() {
  const [slots, setSlots] = useState<ApiLockerSlot[]>([]);
  const [report, setReport] = useState<ApiLockerReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [actioning, setActioning] = useState(false);
  const [espConnected, setEspConnected] = useState(false);

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      /*
       * Live state and the 30-day utilisation report are fetched together on purpose.
       * ADMIN-METRICS.md §4 asks for ONE six-cell object rather than a status grid beside
       * a separate utilisation chart — so the two datasets have to arrive together or the
       * grid renders half-populated and flickers as the second one lands.
       */
      const [live, usage] = await Promise.all([lockersApi.all(), reportsApi.lockers(30)]);
      setSlots(live.slots);
      setReport(usage);
    } catch (err) {
      setSlots([]);
      setReport(null);
      setError(err instanceof Error ? err.message : "Could not reach the locker service.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  const { send: sendWs } = useAdminWs(
    useCallback(
      (msg) => {
        if (msg.type === "LOCKER_UPDATE") fetchSlots();
        else if (msg.type === "ESP_HEALTH") {
          const health = msg as unknown as { connected: boolean; lastSeen: number };
          setEspConnected(
            health.connected && Date.now() - health.lastSeen < 45_000,
          );
        }
      },
      [fetchSlots],
    ),
  );

  const selected = useMemo(
    () => slots.find((s) => s.slotId === selectedSlotId) ?? null,
    [slots, selectedSlotId],
  );

  /*
   * "Unlock (Emergency)" and "Lock" are physical actions, not just record-keeping — an
   * admin reaching for these wants the solenoid to move NOW, not a database row that says
   * it moved. `PATCH /:slotId/status` (lockersApi.updateStatus) only ever writes
   * lockerService.updateSlotStatus, which touches the DB/audit log/LOCKER_UPDATE broadcast
   * and never talks to the ESP32 — confirmed by reading it, not assumed. The real hardware
   * command is sent here, over the same admin WS surface /monitor's "Test Unlock" already
   * proves reaches the real board. Out-of-service/In-service are availability flags only —
   * they deliberately do NOT move the solenoid, so keying this off intent (not the shared
   * "EMPTY" status both Unlock and In-service write) matters.
   *
   * The DB write is awaited BEFORE the WS command, not after: found live (2026-10-01) that
   * with the opposite order, a 429 or any other PATCH failure left the solenoid physically
   * commanded while the record still showed the old status and the admin saw "Action
   * failed" — a locker-contents system should never let the record and the physical lock
   * disagree. Writing the record first means a failed PATCH simply never reaches the ESP32.
   */
  const updateStatus = async (
    slotId: string,
    status: string,
    label: string,
    wsCommand?: "UNLOCK_SLOT" | "LOCK_SLOT",
  ) => {
    setActioning(true);
    try {
      await lockersApi.updateStatus(slotId, status);
      if (wsCommand) sendWs({ type: wsCommand, deviceId: "Kiosk-1", slotId });
      notifySuccess({
        title: `${label} applied`,
        description: wsCommand && !espConnected
          ? `Slot ${slotId} record updated to ${status}. ESP32 is offline — the physical lock was not commanded.`
          : wsCommand === "UNLOCK_SLOT"
            ? `Slot ${slotId} updated to ${status}; the lock is released for 5 seconds, then re-engages.`
            : `Slot ${slotId} updated to ${status}.`,
      });
      fetchSlots();
    } catch (e) {
      notifyError({
        title: "Action failed",
        description: (e as Error).message,
      });
    } finally {
      setActioning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-text-1">Lockers</h1>
        <p className="text-sm text-text-2">
          Monitor slot states, command history, and emergency controls.
        </p>
      </div>

      {loading ? (
        <LoadingStage label="Loading lockers…">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        </LoadingStage>
      ) : error ? (
        <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-surface-bg-2 px-6 py-10 text-center">
          <p className="font-semibold text-text-1">Couldn&apos;t load the fleet</p>
          <p className="mt-1 text-sm text-text-2">{error}</p>
          <Button className="btn-cta mt-4" size="sm" onPress={() => fetchSlots()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Fleet summary. Occupancy is measured against RENTABLE slots — an
              out-of-service slot is not spare capacity. */}
          {report && (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-xl border border-border-subtle bg-surface-bg-2 px-5 py-4">
              <FleetStat
                label="Occupied"
                value={`${report.fleet.occupiedNow} / ${report.fleet.totalSlots - report.fleet.outOfServiceNow}`}
                sub="of rentable slots"
              />
              <FleetStat label="Free" value={String(report.fleet.emptyNow)} sub="ready to rent" />
              <FleetStat
                label="Offline"
                value={String(report.fleet.outOfServiceNow)}
                sub="out of service"
              />
              <FleetStat
                label="Hardware errors"
                value={String(report.fleet.totalErrors)}
                sub={`tracked since ${report.errorTrackingSince}`}
              />
              <p className="ml-auto text-xs text-text-3">
                Utilisation over the last {report.days} days
              </p>
            </div>
          )}

          {/*
            THE fleet grid. ADMIN-METRICS.md §4 is explicit that slot utilisation should be
            "a 6-cell grid with a fill-percentage bar per cell, not a generic chart — this
            should visually echo the physical 6-locker layout ... so utilization data and
            live state read as one coherent object rather than two disconnected widgets".

            Hence 3 columns rather than a responsive 2/3/4: the physical bank is two rows
            of three, and the grid should look like the thing it describes.
          */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {slots.map((slot) => {
              const usage = report?.slots.find((r) => r.slotId === slot.slotId);
              return (
                <Card
                  key={slot.slotId}
                  isPressable
                  className="border border-border-subtle bg-surface-bg-2 text-left transition-colors hover:border-brand-primary-400"
                  onPress={() => setSelectedSlotId(slot.slotId)}
                >
                  <CardBody className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-semibold text-text-1">
                        {slot.slotId}
                      </h3>
                      <StatusChip kind="locker" value={slot.status} />
                    </div>

                    <p className="min-h-[1.25rem] truncate text-sm text-text-2">
                      {slot.currentItem?.title ?? "No current item"}
                    </p>

                    {usage && (
                      <>
                        {/* The fill bar IS the utilisation chart. */}
                        <div>
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-text-3">Utilisation</span>
                            <span className="font-semibold text-text-1">
                              {usage.utilizationPercent}%
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-bg-4">
                            <div
                              className="h-full rounded-full bg-brand-primary-600 transition-[width] duration-500"
                              style={{ width: `${Math.min(usage.utilizationPercent, 100)}%` }}
                            />
                          </div>
                          {usage.downtimePercent > 0 && (
                            <p className="mt-1 text-[11px] text-status-warning-600">
                              {usage.downtimePercent}% of the window out of service
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2 border-t border-border-subtle pt-3 text-center">
                          <SlotMetric
                            label="Dwell"
                            /* null means no completed cycle in the window — say so rather
                               than printing a confident 0h. */
                            value={
                              usage.medianDwellHours === null
                                ? "—"
                                : `${Math.round(usage.medianDwellHours)}h`
                            }
                          />
                          <SlotMetric label="Turnovers" value={String(usage.turnovers)} />
                          <SlotMetric
                            label="Errors"
                            value={String(usage.errorCount)}
                            tone={usage.errorCount > 0 ? "danger" : "normal"}
                          />
                        </div>
                      </>
                    )}
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </>
      )}

      <Drawer
        isOpen={Boolean(selected)}
        placement="right"
        onOpenChange={(open) => {
          if (!open) setSelectedSlotId(null);
        }}
      >
        <DrawerContent className="border-l border-border-subtle bg-surface-bg-2">
          <DrawerHeader className="text-text-1">
            Locker slot details
          </DrawerHeader>
          <DrawerBody>
            {selected ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-border-subtle bg-surface-bg-3 p-3 text-sm text-text-2">
                  <p>Slot: {selected.slotId}</p>
                  <p>Status: {selected.status}</p>
                  <p>Current item: {selected.currentItem?.title ?? "None"}</p>
                  <p>
                    Last event:{" "}
                    {selected.lastEvent
                      ? shortDateTime(selected.lastEvent)
                      : "—"}
                  </p>
                </div>
                <div className="grid gap-2">
                  <Button
                    className="btn-cta"
                    isLoading={actioning}
                    onPress={() =>
                      updateStatus(
                        selected.slotId,
                        "EMPTY",
                        "Unlock (Emergency)",
                        "UNLOCK_SLOT",
                      )
                    }
                  >
                    Unlock (Emergency)
                  </Button>
                  <Button
                    className="btn-cta"
                    isLoading={actioning}
                    onPress={() =>
                      updateStatus(selected.slotId, "LOCKED", "Lock", "LOCK_SLOT")
                    }
                  >
                    Lock
                  </Button>
                  {!espConnected && (
                    <p className="text-center text-[11px] text-status-warning-600">
                      ESP32 is offline — Unlock/Lock will only update the record.
                    </p>
                  )}
                  <Button
                    className="bg-status-danger-600 text-white hover:brightness-110"
                    isLoading={actioning}
                    onPress={() =>
                      updateStatus(
                        selected.slotId,
                        "OUT_OF_SERVICE",
                        "Out-of-service",
                      )
                    }
                  >
                    Out-of-service
                  </Button>
                  <Button
                    className="bg-status-success-600 text-white hover:brightness-110"
                    isLoading={actioning}
                    onPress={() =>
                      updateStatus(selected.slotId, "EMPTY", "In-service")
                    }
                  >
                    In-service
                  </Button>
                </div>
              </div>
            ) : null}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function FleetStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-text-3">{label}</p>
      <p className="font-display text-xl font-semibold text-text-1">{value}</p>
      <p className="text-[11px] text-text-3">{sub}</p>
    </div>
  );
}

function SlotMetric({
  label,
  value,
  tone = "normal",
}: {
  label: string;
  value: string;
  tone?: "normal" | "danger";
}) {
  return (
    <div>
      <p className="text-[11px] text-text-3">{label}</p>
      <p
        className={`text-sm font-semibold ${
          tone === "danger" ? "text-status-danger-600" : "text-text-1"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
