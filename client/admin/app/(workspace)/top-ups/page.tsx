"use client";

/**
 * /top-ups — the manual top-up approval queue (PAYMENT_MODE=MANUAL).
 *
 * Owner ruling 2026-09-19, docs/decisions/manual-payments.md. While PayMongo is off, users
 * send money by GCash with a reference code in the note, and this page is how the system
 * learns the money arrived. Approving credits the user's wallet immediately. Nothing
 * upstream has verified anything, so the page's job is to make the admin check the GCash
 * inbox BEFORE clicking, and to make the reference code easy to match.
 *
 * Template: TEMPLATE-LINKS.md `/admin/*` (TailAdmin), using the review-queue structure the
 * refunds and cashouts queues use. Mirrors /cashouts deliberately: two money queues that
 * behave differently would be a trap.
 */

import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/button";
import { Chip } from "@heroui/chip";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/modal";
import { Select, SelectItem } from "@heroui/select";
import { Skeleton } from "@heroui/skeleton";
import { overlayMotionProps } from "@unithrift/design-system/react";
import { Textarea } from "@heroui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";

import { ResponsiveTable } from "@/components/unithrift/responsive-table";
import { topUpsApi, type ApiManualTopUp } from "@/lib/api-client";
import { peso, shortDateTime } from "@/lib/unithrift-format";
import { topUpStatusClass } from "@/lib/unithrift-status";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

type Filter = "pending" | "paid" | "rejected" | "all";

const statusLabel: Record<ApiManualTopUp["status"], string> = {
  pending: "Waiting",
  paid: "Approved",
  rejected: "Rejected",
};

export default function TopUpsPage() {
  const [requests, setRequests] = useState<ApiManualTopUp[]>([]);
  const [counts, setCounts] = useState({ pending: 0, paid: 0, rejected: 0 });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [selected, setSelected] = useState<ApiManualTopUp | null>(null);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await topUpsApi.adminAll({
        ...(filter !== "all" ? { status: filter } : {}),
        limit: "50",
      });
      setRequests(data.requests);
      setCounts(data.counts);
      setTotal(data.total);
    } catch (e) {
      setRequests([]);
      setError((e as Error).message || "Could not load top-up requests.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openModal = (req: ApiManualTopUp, act: "approve" | "reject") => {
    setSelected(req);
    setAction(act);
    setNotes("");
  };

  const closeModal = () => {
    setSelected(null);
    setAction(null);
    setNotes("");
  };

  const confirm = async () => {
    if (!selected || !action) return;
    setSubmitting(true);
    try {
      if (action === "approve") {
        await topUpsApi.approve(selected.id, notes || undefined);
        notifySuccess({
          title: "Top-up approved",
          description: `${peso(Number(selected.amount))} credited to ${selected.user?.fullName ?? "the user"}.`,
        });
      } else {
        await topUpsApi.reject(selected.id, notes || undefined);
        notifySuccess({ title: "Top-up rejected", description: "Nothing was credited." });
      }
      closeModal();
      fetchAll();
    } catch (e) {
      // A 409 here means someone else decided it first. Refresh so the row shows that.
      notifyError({ title: "Action failed", description: (e as Error).message });
      closeModal();
      fetchAll();
    } finally {
      setSubmitting(false);
    }
  };

  const summary: { key: Exclude<Filter, "all">; label: string; value: number }[] = [
    { key: "pending", label: "Waiting for you", value: counts.pending },
    { key: "paid", label: "Approved", value: counts.paid },
    { key: "rejected", label: "Rejected", value: counts.rejected },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold text-text-1">Top-ups</h1>
          <p className="max-w-2xl text-sm text-text-2">
            Users pay by GCash and put their reference code in the note. Find the transfer
            in the GCash inbox, check the amount and the code match, then approve.
            Approving credits their wallet straight away.
          </p>
        </div>
        <Button size="sm" variant="flat" onPress={fetchAll}>
          Refresh
        </Button>
      </div>

      {/* Counts are across all requests, not just the filtered table. */}
      <div className="grid gap-3 sm:grid-cols-3">
        {summary.map((s) => (
          <button
            key={s.key}
            className={`rounded-xl border bg-surface-bg-2 p-4 text-left transition-colors hover:border-border-strong ${
              filter === s.key ? "border-brand-primary-400" : "border-border-subtle"
            }`}
            type="button"
            onClick={() => setFilter(s.key)}
          >
            <p className="text-xs uppercase tracking-wide text-text-3">{s.label}</p>
            <p className="font-display text-2xl font-semibold text-text-1">
              {loading && requests.length === 0 ? "—" : s.value}
            </p>
          </button>
        ))}
      </div>

      <div className="flex items-end gap-3">
        <Select
          aria-label="Status filter"
          classNames={{ base: "max-w-[200px]", trigger: "bg-surface-bg-2 border border-border-subtle" }}
          label="Show"
          labelPlacement="outside"
          selectedKeys={[filter]}
          onSelectionChange={(keys) => setFilter(Array.from(keys)[0] as Filter)}
        >
          <SelectItem key="pending">Waiting</SelectItem>
          <SelectItem key="paid">Approved</SelectItem>
          <SelectItem key="rejected">Rejected</SelectItem>
          <SelectItem key="all">All</SelectItem>
        </Select>
        <p className="pb-2 text-sm text-text-3">{total} shown</p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-surface-bg-2 px-6 py-10 text-center">
          <p className="font-semibold text-text-1">Couldn&apos;t load top-ups</p>
          <p className="mt-1 text-sm text-text-2">{error}</p>
          <Button className="btn-cta mt-4" size="sm" onPress={fetchAll}>
            Retry
          </Button>
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-subtle bg-surface-bg-2 px-6 py-12 text-center">
          <p className="font-semibold text-text-1">
            {filter === "pending" ? "Nothing waiting" : "No top-ups here"}
          </p>
          <p className="mt-1 text-sm text-text-2">
            {filter === "pending"
              ? "New requests appear here as soon as a user asks to top up."
              : "Try a different filter."}
          </p>
        </div>
      ) : (
        <ResponsiveTable>
          <Table
            aria-label="Top-up requests"
            classNames={{
              base: "rounded-xl border border-border-subtle bg-surface-bg-2",
              th: "bg-surface-bg-3 text-text-2",
              tr: "border-b border-border-subtle",
              td: "text-text-2",
            }}
          >
            <TableHeader>
              <TableColumn>Requested</TableColumn>
              <TableColumn>User</TableColumn>
              <TableColumn>Amount</TableColumn>
              <TableColumn>Reference</TableColumn>
              <TableColumn>Status</TableColumn>
              <TableColumn>Actions</TableColumn>
            </TableHeader>
            <TableBody items={requests}>
              {(req) => (
                <TableRow key={req.id}>
                  <TableCell className="whitespace-nowrap">{shortDateTime(req.createdAt)}</TableCell>
                  <TableCell>
                    <span className="block font-medium text-text-1">{req.user?.fullName ?? "—"}</span>
                    <span className="text-xs text-text-3">{req.user?.email}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-semibold text-text-1">
                    {peso(Number(req.amount))}
                  </TableCell>
                  <TableCell>
                    {/* The thing the admin matches against the GCash note — make it big. */}
                    <span className="font-mono text-base font-semibold tracking-wider text-text-1">
                      {req.reference}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Chip className={topUpStatusClass[req.status]} size="sm">
                      {statusLabel[req.status]}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    {req.status === "pending" ? (
                      <div className="flex gap-2">
                        <Button className="btn-cta" size="sm" onPress={() => openModal(req, "approve")}>
                          Approve
                        </Button>
                        <Button size="sm" variant="flat" onPress={() => openModal(req, "reject")}>
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-text-3">
                        {req.completedAt ? shortDateTime(req.completedAt) : "—"}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ResponsiveTable>
      )}

      <Modal isOpen={!!selected} size="sm" onClose={closeModal} motionProps={overlayMotionProps}>
        <ModalContent>
          <ModalHeader className="text-text-1">
            {action === "approve" ? "Approve this top-up?" : "Reject this top-up?"}
          </ModalHeader>
          <ModalBody className="space-y-3">
            {selected && (
              <>
                <div className="rounded-lg border border-border-subtle bg-surface-bg-3 p-3 text-sm">
                  <p className="font-display text-xl font-semibold text-text-1">
                    {peso(Number(selected.amount))}
                  </p>
                  <p className="text-text-2">{selected.user?.fullName ?? "—"}</p>
                  <p className="mt-1 font-mono text-base font-semibold tracking-wider text-text-1">
                    {selected.reference}
                  </p>
                </div>
                {action === "approve" ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-100 px-3 py-2 text-xs text-amber-800">
                    Only approve if the GCash inbox shows {peso(Number(selected.amount))} with{" "}
                    <span className="font-mono font-semibold">{selected.reference}</span> in the
                    note. This credits their wallet now and can&apos;t be undone.
                  </p>
                ) : (
                  <p className="text-xs text-text-2">
                    Nothing is credited. If they did send money, it has to be returned by hand.
                  </p>
                )}
                <Textarea
                  classNames={{ inputWrapper: "bg-surface-bg-3 border border-border-subtle" }}
                  label="Note for the audit log (optional)"
                  labelPlacement="outside"
                  placeholder={
                    action === "approve"
                      ? "e.g. GCash ref 1234 567 890123"
                      : "e.g. No matching transfer after 48h"
                  }
                  value={notes}
                  onValueChange={setNotes}
                />
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="flat" onPress={closeModal}>
              Cancel
            </Button>
            <Button
              className={action === "approve" ? "btn-cta" : "bg-brick-700 text-white"}
              isLoading={submitting}
              onPress={confirm}
            >
              {action === "approve" ? "Approve and credit" : "Reject"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
