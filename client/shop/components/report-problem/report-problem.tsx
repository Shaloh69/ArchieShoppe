"use client";

// Reference: design/references/components/modal/ (the FormDialog) with elements/checkbox-radio-switch, elements/text-input and
// elements/button; the photo picker is the refund form's (pages/shop-refunds-new), the same dashed drop box.
//
// Phase 5E E11.16 / E11.18: "Report a problem" on an order (the buyer on /history Purchases, the seller on Sales) or on a listing.
// Reason + what happened + up to 3 photos or videos; one open report per order per side, so a second try is refused by the API
// and the button is replaced by the report's own line (ReportLine). The reporter is told the outcome and the admin's note.

import { useState } from "react";

import { Button } from "@/components/button/button";
import { RadioGroup } from "@/components/choice/choice";
import { Icon } from "@/components/icon/icon";
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { TextArea } from "@/components/text-field/text-field";
import { showToast } from "@/components/toast/toast";
import { problemReportsApi, type MyProblemReport, type ProblemReason } from "@/lib/api-client";

import "../top-up-form/top-up-form.css";
import "./report-problem.css";

const MAX_MEDIA = 3;
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime"];

export const REASON_WORD: Record<ProblemReason, string> = {
  TOOK_MORE_THAN_PAID: "Took more than was paid for",
  WRONG_OR_DAMAGED_ITEM: "Wrong or damaged item",
  LOCKER_LEFT_OPEN: "Locker left open",
  DID_NOT_SHOW: "Did not show",
  PROHIBITED_LISTING: "Prohibited listing",
  FAKE_LISTING: "Fake listing",
  NEVER_DROPPED_OFF: "Never dropped off",
  ABUSE: "Abuse",
  OTHER: "Something else",
};

type Kind = "buyer" | "seller" | "listing" | "user";
const CHOICES: Record<Kind, { value: ProblemReason; label: string; hint: string }[]> = {
  buyer: [
    { value: "WRONG_OR_DAMAGED_ITEM", label: "Wrong or damaged item", hint: "It was not as listed, or it was broken" },
    { value: "LOCKER_LEFT_OPEN", label: "Locker would not lock", hint: "The door was left open or would not close" },
    { value: "OTHER", label: "Something else", hint: "Say what happened below" },
  ],
  seller: [
    { value: "TOOK_MORE_THAN_PAID", label: "Took more than was paid for", hint: "The buyer took more than they bought" },
    { value: "DID_NOT_SHOW", label: "The buyer did not show", hint: "They never came for the item" },
    { value: "LOCKER_LEFT_OPEN", label: "Locker left open", hint: "The buyer left the door open" },
    { value: "OTHER", label: "Something else", hint: "Say what happened below" },
  ],
  user: [
    { value: "ABUSE", label: "Abuse or harassment", hint: "Rude, threatening or unsafe, outside a chat message" },
    { value: "FAKE_LISTING", label: "Fake listings", hint: "They list things that are not real" },
    { value: "OTHER", label: "Something else", hint: "Say what happened below" },
  ],
  listing: [
    { value: "PROHIBITED_LISTING", label: "Not allowed on the shop", hint: "Something that should not be sold here" },
    { value: "FAKE_LISTING", label: "Fake or misleading", hint: "The photos or description are not real" },
    { value: "NEVER_DROPPED_OFF", label: "Never dropped off", hint: "The seller does not leave items in the locker" },
    { value: "OTHER", label: "Something else", hint: "Say what happened below" },
  ],
};

export interface ReportProblemProps {
  kind: Kind;
  orderId?: string;
  itemId?: string;
  /** kind "user": the person being reported. */
  userId?: string;
  /** What the person is reporting, for the dialog's description ("Canvas tote bag"). */
  subject?: string;
  label?: string;
  onSent?: (report: MyProblemReport) => void;
}

export function ReportProblem({ kind, orderId, itemId, subject, userId, label = "Report a problem", onSent }: ReportProblemProps) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [reason, setReason] = useState<ProblemReason | "">("");

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          setFiles([]);
          setReason("");
          setOpen(true);
        }}
        data-report-open={kind}
      >
        {label}
      </Button>
      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={kind === "listing" ? "Report this listing" : kind === "user" ? "Report this person" : "Report a problem with this order"}
        description={subject ? `${subject}. An admin reads this and decides; you will be told the outcome.` : "An admin reads this and decides; you will be told the outcome."}
        submitLabel="Send report"
        data-report-dialog={kind}
        onSubmit={async (form) => {
          const text = String(new FormData(form).get("text") ?? "").trim();
          const errors: Record<string, string> = {};
          if (!reason) errors.reason = "Choose what went wrong.";
          if (text.length < 10) errors.text = "Say what happened (at least 10 characters).";
          if (files.length > MAX_MEDIA) errors.media = `Up to ${MAX_MEDIA} photos or videos.`;
          if (files.some((f) => !MEDIA_TYPES.includes(f.type))) errors.media = "Photos (jpg, png, webp) or videos (mp4, webm, mov) only.";
          if (Object.keys(errors).length) throw new FormError(errors);
          let report: MyProblemReport;
          try {
            report = (await problemReportsApi.create({ target: kind === "listing" ? "LISTING" : kind === "user" ? "USER" : "ORDER", orderId, itemId, userId, reason: reason as ProblemReason, text })).report;
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          if (files.length) {
            // The report exists now: a failed upload must not make the person send it twice.
            try {
              await problemReportsApi.addMedia(report.id, files);
            } catch (e) {
              showToast({ tone: "warning", title: "Report sent, photos did not upload", detail: modalErrorMessage(e) });
            }
          }
          setOpen(false);
          showToast({ tone: "success", title: "Report sent", detail: "An admin will look at it. You will be told what they decided." });
          onSent?.(report);
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            <RadioGroup legend="What went wrong?" name="reason" value={reason} onValueChange={(v) => setReason(v as ProblemReason)} options={CHOICES[kind].map((c) => ({ value: c.value, label: c.label, hint: c.hint }))} error={fieldErrors.reason} data-report-reason="" />
            <TextArea label="What happened" name="text" rows={4} maxChars={1000} hint="At least 10 characters." disabled={busy} error={fieldErrors.text} data-report-text="" />
            <label className="topup-proof-file" data-report-media={files.length}>
              <span className="type-body font-semibold">Photos or videos (optional, up to {MAX_MEDIA})</span>
              <span className="type-body-sm text-paper-11">Photos up to 8 MB, videos up to 50 MB.</span>
              <input type="file" name="media" multiple accept={MEDIA_TYPES.join(",")} disabled={busy} onChange={(e) => setFiles(Array.from(e.target.files ?? []))} data-report-media-input="" />
              {files.length > 0 && <span className="type-body-sm">{files.map((f) => f.name).join(", ")}</span>}
              {fieldErrors.media && (
                <span role="alert" className="type-body-sm text-critical-11" data-report-media-error="">
                  {fieldErrors.media}
                </span>
              )}
            </label>
          </>
        )}
      </FormDialog>
    </>
  );
}

/** What happened to a report the person sent: waiting, or the admin's decision and note (never what was done to the other person). */
export function ReportLine({ report }: { report: MyProblemReport }) {
  const open = report.status === "OPEN";
  return (
    <p className="order-return type-body-sm" data-tone={open ? "notice" : "caution"} data-report-line={report.status} data-report-id={report.id}>
      <Icon name={open ? "in-progress" : "success"} size="xs" />
      <span>
        {open
          ? `You reported a problem (${REASON_WORD[report.reason]}): an admin will look at it.`
          : `Your report (${REASON_WORD[report.reason]}) was ${report.status === "ACTIONED" ? "acted on" : "closed"}${report.decision ? `: “${report.decision}”` : "."}`}
      </span>
    </p>
  );
}
