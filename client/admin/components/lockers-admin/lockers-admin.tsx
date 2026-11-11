"use client";

// Reference: design/references/pages/admin-lockers/
//
// /lockers REBUILT by the owner's request (2026-11-10, Phase 5E E8.2; docs/decisions/admin-lockers-revamp.md), from the template
// (CLAUDE.md §1 rule 2a): pages/admin-subscriptions' door plates and raised cards, pages/admin-openings' head and muted lines,
// the test frame in theming/imagery's capture print (as components/photo-compare draws it), elements/status-pill (slot kind),
// SegmentedControl for the camera, components/modal's ConfirmDialog (danger) for the emergency unlock, elements/button.
//
// Physical actions keep the old page's order (2026-10-01, found live): the record is written first, then the solenoid is
// commanded over the admin WS, so a failed write never moves the lock.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { Icon } from "@/components/icon/icon";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea } from "@/components/text-field/text-field";
import { useAdminWs } from "@/hooks/use-ws";
import {
  lockersApi,
  reportsApi,
  subscriptionsApi,
  type AwaitingCollection,
  type ApiCameraStatus,
  type ApiCameraTest,
  type ApiLockerEvent,
  type ApiLockerReport,
  type ApiLockerSlot,
} from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

import "../subscriptions-admin/subscriptions-admin.css";
import "../openings-admin/openings-admin.css";
import "./lockers-admin.css";

type Data = { slots: ApiLockerSlot[]; report: ApiLockerReport | null; cameras: ApiCameraStatus | null; awaiting: AwaitingCollection[] | null };
type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; data: Data };
type Test = { kind: "running"; cameraIndex?: number } | { kind: "done"; result: ApiCameraTest } | { kind: "failed"; message: string; cameraIndex?: number };

const CAMERA_CHOICES = ["default", "0", "1", "2", "3", "4", "5"];
const plateNo = (slotId: string) => slotId.replace(/^S-0?/, "");
const defaultCamera = (slotId: string) => Math.max(0, Number(slotId.replace(/\D/g, "")) - 1);
const SOURCE: Record<string, string> = { ESP32: "Locker board", SYSTEM: "System", ADMIN: "Admin" };
const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
// LockerSlot.lastEvent is a String: today's writers store an ISO time, older ones (the seed among them) an event name.
const lastEventText = (v: string | null | undefined) => {
  if (!v) return "None yet";
  return Number.isNaN(Date.parse(v)) ? sentence(v) : formatWhen(v);
};
const seconds = (ms: number | null | undefined) => (ms === null || ms === undefined ? "" : `${(ms / 1000).toFixed(1)} s`);

function lastTestLine(t: ApiCameraStatus["slots"][number]["lastTest"] | undefined) {
  if (!t) return { text: "Never tested", tone: "muted" as const };
  return t.ok ? { text: `Tested ${formatWhen(t.at)}`, tone: "ok" as const } : { text: `Test failed ${formatWhen(t.at)}`, tone: "bad" as const };
}

/**
 * 2026-11-11 (owner: re-verify cameras that moved; docs/decisions/camera-identity-by-usb-path.md): a camera that changed USB
 * port, or went missing, says so on its locker before the last test line.
 */
function cardLine(cam: ApiCameraStatus["slots"][number] | undefined) {
  if (cam?.cameraState === "missing") return { text: "Camera missing", tone: "bad" as const };
  if (cam?.cameraState === "moved") return { text: "Camera moved: test it", tone: "warn" as const };
  if (cam?.cameraState === "absent") return { text: `No camera ${cam.cameraIndex}`, tone: "bad" as const };
  return lastTestLine(cam?.lastTest);
}

function cameraNotice(cam: ApiCameraStatus["slots"][number] | undefined) {
  if (!cam) return null;
  if (cam.cameraState === "missing")
    return `Camera ${cam.cameraIndex} is missing: unplugged, or moved to another USB port. Plug it back in, or test the other cameras below to find it.`;
  if (cam.cameraState === "moved") return `Camera ${cam.cameraIndex} was moved to another USB port. Test it to check it still watches this locker.`;
  if (cam.cameraState === "absent") return `The kiosk PC has no camera ${cam.cameraIndex}. Pick another camera below.`;
  return null;
}

function Health({ data, boardOnline }: { data: Data; boardOnline: boolean | null }) {
  const f = data.report?.fleet;
  const cams = data.cameras;
  return (
    <ul className="lk-health" aria-label="Locker bank health" data-lockers-health="">
      <li className="lk-health-tile" data-health="board" data-online={boardOnline === null ? "unknown" : String(boardOnline)}>
        <Icon name={boardOnline ? "success" : boardOnline === null ? "in-progress" : "warning"} size="md" />
        <span>
          <strong>Locker board</strong>
          <span className="subs-muted">{boardOnline === null ? "Waiting for its heartbeat…" : boardOnline ? "Online: locks answer" : "Offline: locks will not move"}</span>
        </span>
      </li>
      <li className="lk-health-tile" data-health="cameras" data-online={cams ? String(cams.online) : "unknown"} data-missing={cams?.missing?.length ? "true" : undefined}>
        <Icon name={cams?.online && !cams.missing?.length ? "photographed" : "warning"} size="md" />
        <span>
          <strong>Camera service</strong>
          <span className="subs-muted">
            {!cams
              ? "Not known"
              : cams.online
                ? `Online: ${cams.cameras.length} camera${cams.cameras.length === 1 ? "" : "s"} found${cams.missing?.length ? ` · ${cams.missing.length} missing` : ""}`
                : "Offline: no tests, photos or recordings"}
          </span>
        </span>
      </li>
      {f && (
        <li className="lk-health-tile" data-health="occupancy">
          <Icon name="locker" size="md" />
          <span>
            <strong className="tnum">
              {f.occupiedNow} of {f.totalSlots - f.outOfServiceNow} in use
            </strong>
            <span className="subs-muted">
              {f.emptyNow} free{f.outOfServiceNow ? ` · ${f.outOfServiceNow} out of service` : ""}
            </span>
          </span>
        </li>
      )}
    </ul>
  );
}

function LockerCard({ slot, data, selected, frame, onPick }: { slot: ApiLockerSlot; data: Data; selected: boolean; frame?: string; onPick: () => void }) {
  const cam = data.cameras?.slots.find((s) => s.slotId === slot.slotId);
  const usage = data.report?.slots.find((r) => r.slotId === slot.slotId);
  const line = cardLine(cam);
  return (
    <li>
      <button type="button" className="lk-card" aria-pressed={selected} onClick={onPick} data-locker-card={slot.slotId} data-has-thumb={frame ? "true" : "false"}>
        <span className="subs-plate lk-plate" aria-hidden>
          <span className="subs-plate-label">Locker</span>
          <span className="subs-plate-no tnum">{plateNo(slot.slotId)}</span>
        </span>
        <span className="lk-card-text">
          <span className="lk-card-top">
            <span className="sr-only">Locker {slot.slotId}</span>
            <StatusPill kind="slot" status={slot.status} size="sm" />
          </span>
          <span className={`lk-card-item${slot.currentItem ? "" : " lk-card-item-none"}`}>{slot.currentItem?.title ?? "No item"}</span>
          <span className="subs-muted tnum">
            Camera {cam?.cameraIndex ?? defaultCamera(slot.slotId)}
            {cam && !cam.assigned ? " (default)" : ""}
            {usage ? ` · ${usage.utilizationPercent}% used` : ""}
          </span>
          <span
            className={`lk-test lk-test-${line.tone}`}
            data-locker-last-test={cam?.lastTest ? (cam.lastTest.ok ? "ok" : "failed") : "never"}
            data-locker-camera-state={cam?.cameraState ?? "unknown"}
          >
            {line.text}
          </span>
        </span>
        {frame && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="lk-thumb" src={frame} alt="" data-locker-thumb="" />
        )}
      </button>
    </li>
  );
}

function Panel({
  slot,
  data,
  test,
  boardOnline,
  onTest,
  onAssign,
  onStatus,
  onUnlock,
  onClear,
}: {
  slot: ApiLockerSlot;
  data: Data;
  test?: Test;
  boardOnline: boolean | null;
  onTest: (cameraIndex?: number) => void;
  onAssign: (cameraIndex: number | null) => Promise<void>;
  onStatus: (status: "LOCKED" | "OUT_OF_SERVICE" | "EMPTY", label: string, command?: "LOCK_SLOT") => Promise<void>;
  onUnlock: () => void;
  onClear: (item: AwaitingCollection) => void;
}) {
  const cam = data.cameras?.slots.find((s) => s.slotId === slot.slotId);
  const usage = data.report?.slots.find((r) => r.slotId === slot.slotId);
  const current = cam?.assigned ? String(cam.cameraIndex) : "default";
  const [choice, setChoice] = useState(current);
  const [events, setEvents] = useState<ApiLockerEvent[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setChoice(current), [current, slot.slotId]);
  useEffect(() => {
    let live = true;
    setEvents(null);
    lockersApi.events(slot.slotId, 8).then((r) => live && setEvents(r.events), () => live && setEvents([]));
    return () => {
      live = false;
    };
  }, [slot.slotId, slot.status]);

  const chosenIndex = choice === "default" ? defaultCamera(slot.slotId) : Number(choice);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const outOfService = slot.status === "OUT_OF_SERVICE";
  // Phase 5E E11.22: the item in this locker whose rental ended (off sale, still inside), if any.
  const waiting = data.awaiting?.find((a) => a.slotId === slot.slotId);

  return (
    <section className="lk-panel" aria-labelledby="lk-panel-title" data-locker-panel={slot.slotId}>
      <header className="lk-panel-head">
        <span className="subs-plate lk-plate" aria-hidden>
          <span className="subs-plate-label">Locker</span>
          <span className="subs-plate-no tnum">{plateNo(slot.slotId)}</span>
        </span>
        <div>
          <h2 id="lk-panel-title" className="lk-h2">
            Locker {slot.slotId}
          </h2>
          <StatusPill kind="slot" status={slot.status} size="sm" />
        </div>
      </header>

      <section className="lk-section" aria-labelledby="lk-overview">
        <h3 id="lk-overview" className="lk-h3">
          Overview
        </h3>
        <dl className="lk-facts">
          <dt>Holding</dt>
          <dd>{slot.currentItem?.title ?? "Nothing"}</dd>
          <dt>Last event</dt>
          <dd>{lastEventText(slot.lastEvent)}</dd>
          {usage && (
            <>
              <dt>Last 30 days</dt>
              <dd className="tnum">
                {usage.utilizationPercent}% in use · {usage.turnovers} turnover{usage.turnovers === 1 ? "" : "s"} · {usage.errorCount} fault
                {usage.errorCount === 1 ? "" : "s"}
              </dd>
            </>
          )}
        </dl>
      </section>

      {waiting && (
        <section className="lk-section" aria-labelledby="lk-collect" data-locker-collect={waiting.clearable ? "clearable" : "waiting"}>
          <h3 id="lk-collect" className="lk-h3">
            Waiting to be collected
          </h3>
          <p className="lk-notice" data-locker-collect-note="">
            <Icon name="hold" size="sm" /> The rental for {waiting.title} ended {formatWhen(waiting.awaitingCollectionSince)}, with it inside.{" "}
            {waiting.clearable
              ? `${waiting.seller.fullName} did not collect it in time: it can go to the counter.`
              : `${waiting.seller.fullName} can collect it with their seller code until ${formatWhen(waiting.clearableAt)}.`}
          </p>
          <div className="subs-actions">
            <Button size="sm" variant="danger" icon="locker-open" disabled={!waiting.clearable} onClick={() => onClear(waiting)} data-locker-clear="">
              Clear to the counter
            </Button>
            {!waiting.clearable && <span className="subs-muted">Possible from {formatWhen(waiting.clearableAt)}</span>}
          </div>
        </section>
      )}

      <section className="lk-section" aria-labelledby="lk-camera" data-locker-camera="">
        <h3 id="lk-camera" className="lk-h3">
          Camera
        </h3>
        <figure className="open-print lk-print" data-locker-frame={test?.kind ?? "none"}>
          {test?.kind === "done" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="lk-frame" src={test.result.image} alt={`Test frame from camera ${test.result.cameraIndex} for locker ${slot.slotId}`} data-locker-test-image="" />
          ) : (
            <div className="lk-frame lk-frame-empty">
              {test?.kind === "running" ? "Asking the camera for a frame…" : test?.kind === "failed" ? "No frame" : "Press Test camera to see what it sees"}
            </div>
          )}
          <figcaption className="open-caption">
            <strong>Camera {test?.kind === "done" ? test.result.cameraIndex : cam?.cameraIndex ?? defaultCamera(slot.slotId)}</strong>
            <span className="tnum">{test?.kind === "done" ? seconds(test.result.ms) : cam?.assigned ? "assigned" : "default"}</span>
          </figcaption>
        </figure>
        {cameraNotice(cam) && test?.kind !== "done" && (
          <p className={`lk-notice lk-notice-${cam?.cameraState}`} data-locker-camera-notice={cam?.cameraState}>
            <Icon name="warning" size="sm" /> {cameraNotice(cam)}
          </p>
        )}
        {test?.kind === "failed" && (
          <p className="lk-error" role="alert" data-locker-test-error="">
            <Icon name="error" size="sm" /> {test.message}
          </p>
        )}
        <div className="subs-actions">
          <Button size="sm" variant="secondary" icon="photographed" loading={test?.kind === "running"} onClick={() => onTest()} data-locker-test="">
            Test camera
          </Button>
          <span className="subs-muted">{lastTestLine(cam?.lastTest).text}</span>
        </div>
      </section>

      <section className="lk-section" aria-labelledby="lk-settings" data-locker-settings="">
        <h3 id="lk-settings" className="lk-h3">
          Settings
        </h3>
        <p className="subs-muted">
          Which camera watches this locker. Auto is camera {defaultCamera(slot.slotId)}, the kiosk&apos;s order. Test a camera to see it
          points at this locker, then save.
        </p>
        <SegmentedControl
          legend="Camera for this locker"
          name={`lk-camera-${slot.slotId}`}
          value={choice}
          onChange={setChoice}
          options={CAMERA_CHOICES.map((c) => ({ value: c, label: c === "default" ? "Auto" : c }))}
          data-locker-camera-choice=""
        />
        <div className="subs-actions">
          <Button size="sm" variant="outline" icon="photographed" disabled={busy || test?.kind === "running"} onClick={() => onTest(chosenIndex)} data-locker-test-choice="">
            Test camera {chosenIndex}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={choice === current}
            loading={busy}
            onClick={() => run(() => onAssign(choice === "default" ? null : Number(choice)))}
            data-locker-camera-save=""
          >
            Save
          </Button>
        </div>
      </section>

      <section className="lk-section" aria-labelledby="lk-events" data-locker-events={events === null ? "loading" : String(events.length)}>
        <h3 id="lk-events" className="lk-h3">
          Recent events
        </h3>
        {events === null ? (
          <SkeletonGroup label="Loading the events">
            <Bone w="80%" />
            <Bone w="60%" />
          </SkeletonGroup>
        ) : events.length === 0 ? (
          <p className="subs-muted">Nothing recorded for this locker yet.</p>
        ) : (
          <ol className="lk-events">
            {events.map((e) => (
              <li key={e.id} data-locker-event={e.eventType}>
                <span>{sentence(e.eventType)}</span>
                <span className="subs-muted">
                  {SOURCE[e.source] ?? sentence(e.source)} · {formatWhen(e.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="lk-section" aria-labelledby="lk-actions">
        <h3 id="lk-actions" className="lk-h3">
          Actions
        </h3>
        {boardOnline === false && (
          <p className="lk-error" data-locker-board-offline="">
            <Icon name="warning" size="sm" /> The locker board is offline: these update the record only, the lock does not move.
          </p>
        )}
        <div className="subs-actions">
          <Button size="sm" variant="secondary" icon="locker" disabled={busy} onClick={() => run(() => onStatus("LOCKED", "Locked", "LOCK_SLOT"))} data-locker-lock="">
            Lock
          </Button>
          {outOfService ? (
            <Button size="sm" variant="outline" icon="success" disabled={busy} onClick={() => run(() => onStatus("EMPTY", "Back in service"))} data-locker-in-service="">
              Back in service
            </Button>
          ) : (
            <Button size="sm" variant="outline" icon="cancelled" disabled={busy} onClick={() => run(() => onStatus("OUT_OF_SERVICE", "Out of service"))} data-locker-out-of-service="">
              Out of service
            </Button>
          )}
          <Button size="sm" variant="danger" icon="locker-open" disabled={busy} onClick={onUnlock} data-locker-unlock="">
            Emergency unlock
          </Button>
        </div>
      </section>
    </section>
  );
}

export function LockersAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const selectedId = params.get("slot");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [boardOnline, setBoardOnline] = useState<boolean | null>(null);
  const [tests, setTests] = useState<Record<string, Test>>({});
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [testingAll, setTestingAll] = useState(false);
  const [clearing, setClearing] = useState<AwaitingCollection | null>(null);

  const load = useCallback(async () => {
    try {
      const [live, report, cameras, awaiting] = await Promise.all([
        lockersApi.all(),
        reportsApi.lockers(30).catch(() => null),
        lockersApi.cameraStatus().catch(() => null),
        subscriptionsApi.awaitingCollection().then((r) => r.items, () => null),
      ]);
      setState({ kind: "ready", data: { slots: live.slots, report, cameras, awaiting } });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const { send } = useAdminWs(
    useCallback(
      (msg) => {
        if (msg.type === "LOCKER_UPDATE" || msg.type === "CAMERA_SERVER_STATUS") void load();
        else if (msg.type === "ESP_HEALTH") {
          const h = msg as unknown as { connected: boolean; lastSeen: number };
          setBoardOnline(h.connected && Date.now() - h.lastSeen < 45_000);
        }
      },
      [load],
    ),
  );

  const data = state.kind === "ready" ? state.data : null;
  const selected = useMemo(() => data?.slots.find((s) => s.slotId === selectedId) ?? null, [data, selectedId]);

  const pick = (slotId: string) => {
    const next = new URLSearchParams(params.toString());
    next.set("slot", slotId);
    router.replace(`/lockers?${next}`, { scroll: false });
  };

  const testCamera = async (slotId: string, cameraIndex?: number) => {
    setTests((t) => ({ ...t, [slotId]: { kind: "running", cameraIndex } }));
    try {
      const result = await lockersApi.cameraTest(slotId, cameraIndex);
      setTests((t) => ({ ...t, [slotId]: { kind: "done", result } }));
    } catch (e) {
      setTests((t) => ({ ...t, [slotId]: { kind: "failed", cameraIndex, message: (e as Error).message || "The camera did not answer" } }));
    }
    const cameras = await lockersApi.cameraStatus().catch(() => null);
    if (cameras) setState((s) => (s.kind === "ready" ? { kind: "ready", data: { ...s.data, cameras } } : s));
  };

  const testAll = async () => {
    if (!data) return;
    setTestingAll(true);
    for (const s of data.slots) await testCamera(s.slotId);
    setTestingAll(false);
  };

  const assign = async (slotId: string, cameraIndex: number | null) => {
    try {
      await lockersApi.updateCameraAssignment(slotId, cameraIndex);
      notifySuccess({ title: "Camera saved", description: cameraIndex === null ? `Locker ${slotId} uses its default camera.` : `Locker ${slotId} uses camera ${cameraIndex}.` });
      await load();
    } catch (e) {
      notifyError({ title: "Not saved", description: (e as Error).message });
    }
  };

  const setStatus = async (slotId: string, status: string, label: string, command?: "UNLOCK_SLOT" | "LOCK_SLOT") => {
    try {
      await lockersApi.updateStatus(slotId, status);
      if (command) send({ type: command, deviceId: "Kiosk-1", slotId });
      notifySuccess({
        title: `${label}: locker ${slotId}`,
        description:
          command && boardOnline === false
            ? "The record is updated; the board is offline, so the lock did not move."
            : command === "UNLOCK_SLOT"
              ? "The door releases for 5 seconds, then locks again. The opening is recorded."
              : undefined,
      });
      await load();
    } catch (e) {
      notifyError({ title: `${label} failed`, description: (e as Error).message });
    }
  };

  return (
    <article className="subs lk" data-lockers={state.kind}>
      <header className="lk-head">
        <div className="subs-head">
          <h1 className="subs-h1">Lockers</h1>
          <p className="subs-muted">The six lockers as they stand: what each holds, its camera, and the controls. Pick a locker to open its panel.</p>
        </div>
        {data && (
          <Button size="sm" variant="secondary" icon="photographed" loading={testingAll} disabled={!data.cameras?.online} onClick={() => void testAll()} data-lockers-test-all="">
            Test every camera
          </Button>
        )}
      </header>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the lockers" className="lk-bank">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Bone key={i} shape="block" w="100%" h="7.5rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The lockers did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {data && (
        <>
          <Health data={data} boardOnline={boardOnline} />
          <div className="lk-main" data-has-panel={selected ? "true" : "false"}>
            <ul className="lk-bank" aria-label="Lockers">
              {data.slots.map((s) => {
                const t = tests[s.slotId];
                return (
                  <LockerCard key={s.slotId} slot={s} data={data} selected={s.slotId === selectedId} frame={t?.kind === "done" ? t.result.image : undefined} onPick={() => pick(s.slotId)} />
                );
              })}
            </ul>
            {selected ? (
              <Panel
                key={selected.slotId}
                slot={selected}
                data={data}
                test={tests[selected.slotId]}
                boardOnline={boardOnline}
                onTest={(i) => void testCamera(selected.slotId, i)}
                onAssign={(i) => assign(selected.slotId, i)}
                onStatus={(status, label, command) => setStatus(selected.slotId, status, label, command)}
                onUnlock={() => setUnlocking(selected.slotId)}
                onClear={setClearing}
              />
            ) : (
              <div className="lk-panel lk-panel-hint" data-locker-panel="none">
                <Icon name="locker" size="xl" weight="duotone" />
                <p className="subs-title">Pick a locker</p>
                <p className="subs-muted">Its panel shows what it holds, a camera test, which camera watches it, its recent events and the controls.</p>
              </div>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!unlocking}
        onClose={() => setUnlocking(null)}
        title={`Open locker ${unlocking ?? ""} now?`}
        confirmLabel="Unlock it"
        tone="danger"
        data-locker-unlock-dialog=""
        onConfirm={async () => {
          if (!unlocking) return;
          await setStatus(unlocking, "EMPTY", "Emergency unlock", "UNLOCK_SLOT");
          setUnlocking(null);
        }}
      >
        The door releases for 5 seconds, then locks again. Whatever is inside can be taken: use this only when a person is at the locker.
        The opening is recorded under your name, and filmed when the camera service is online.
      </ConfirmDialog>

      <FormDialog
        open={!!clearing}
        onClose={() => setClearing(null)}
        title={`Clear locker ${clearing?.slotId ?? ""} to the counter?`}
        description={
          clearing
            ? `The door opens for 5 seconds so ${clearing.title} can be taken to the counter. ${clearing.seller.fullName} is told, the locker is free again, and the opening is recorded under your name with your reason.`
            : undefined
        }
        submitLabel="Open and clear"
        data-locker-clear-dialog=""
        onSubmit={async (form) => {
          if (!clearing) return;
          const reason = String(new FormData(form).get("reason") ?? "").trim();
          if (reason.length < 5) throw new FormError({ reason: "Say why (at least 5 characters)." });
          try {
            await subscriptionsApi.clearToCounter(clearing.id, reason);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          notifySuccess({ title: `Locker ${clearing.slotId} cleared`, description: `${clearing.title} goes to the counter.` });
          setClearing(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <TextArea label="Why" name="reason" rows={2} maxChars={500} disabled={busy} error={fieldErrors.reason} defaultValue="Not collected within 7 days of the rental ending." data-locker-clear-reason="" />
        )}
      </FormDialog>
    </article>
  );
}
