"use client";

// Reference: design/references/components/modal/ (ConfirmDialog and FormDialog) with elements/button, elements/text-input and the
// refund form's photo box (pages/shop-refunds-new).
//
// Phase 5E E11.23 (docs/decisions/disputes-and-seller-answers.md): the seller's side of a refund request, on /history Sales. Once,
// within 48 h of the request: agree, or contest with a note (10+ characters) and up to 3 photos or videos. The admin still makes the
// decision and reads both sides; no answer changes nothing.

import { useState } from "react";

import { Button } from "@/components/button/button";
import { formatDeadline } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { TextArea } from "@/components/text-field/text-field";
import { showToast } from "@/components/toast/toast";
import { refundsApi, type ApiOrder } from "@/lib/api-client";

import "../top-up-form/top-up-form.css";

const ANSWER_HOURS = 48;
const MAX_MEDIA = 3;
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime"];

export function SellerAnswer({ order, onChanged }: { order: ApiOrder; onChanged: () => void }) {
  const refund = order.refund;
  const [agreeing, setAgreeing] = useState(false);
  const [contesting, setContesting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  if (!refund) return null;

  if (refund.sellerResponse) {
    return (
      <p className="order-return type-body-sm" data-tone="notice" data-seller-answer={refund.sellerResponse}>
        <Icon name="success" size="xs" />
        <span>
          {refund.sellerResponse === "ACCEPT" ? "You agreed to this refund. An admin makes the final decision." : "You contested this refund. An admin reads both sides and decides."}
          {refund.sellerNote ? <> &ldquo;{refund.sellerNote}&rdquo;</> : null}
        </span>
      </p>
    );
  }

  const open = refund.status === "REQUESTED" || refund.status === "PROCESSING";
  const by = new Date(new Date(refund.requestedAt).getTime() + ANSWER_HOURS * 3_600_000);
  if (!open || by.getTime() < Date.now()) return null;

  return (
    <div className="order-answer" data-seller-answer="open">
      <p className="type-body-sm">
        Answer by {formatDeadline(by.toISOString())}. An admin decides either way; your side is what they read.
      </p>
      <div className="order-actions">
        <Button size="sm" variant="secondary" onClick={() => setAgreeing(true)} data-seller-agree="">
          Agree to the refund
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setFiles([]);
            setContesting(true);
          }}
          data-seller-contest=""
        >
          Contest it
        </Button>
      </div>

      <ConfirmDialog
        open={agreeing}
        onClose={() => setAgreeing(false)}
        title="Agree to this refund?"
        confirmLabel="Yes, I agree"
        cancelLabel="Not yet"
        data-seller-agree-dialog=""
        onConfirm={async () => {
          await refundsApi.sellerRespond(refund.id, "ACCEPT");
          setAgreeing(false);
          showToast({ tone: "success", title: "Your answer was sent", detail: "An admin makes the final decision." });
          onChanged();
        }}
      >
        The buyer is told you agree. The item still has to come back to its locker, and an admin makes the final decision.
      </ConfirmDialog>

      <FormDialog
        open={contesting}
        onClose={() => setContesting(false)}
        title="Contest this refund"
        description="Tell the admin why the buyer's request is not right. They read it beside the buyer's reason and photos."
        submitLabel="Send"
        data-seller-contest-dialog=""
        onSubmit={async (form) => {
          const note = String(new FormData(form).get("note") ?? "").trim();
          const errors: Record<string, string> = {};
          if (note.length < 10) errors.note = "Tell the admin why (at least 10 characters).";
          if (files.length > MAX_MEDIA) errors.media = `Up to ${MAX_MEDIA} photos or videos.`;
          if (files.some((f) => !MEDIA_TYPES.includes(f.type))) errors.media = "Photos (jpg, png, webp) or videos (mp4, webm, mov) only.";
          if (Object.keys(errors).length) throw new FormError(errors);
          try {
            await refundsApi.sellerRespond(refund.id, "CONTEST", note);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          if (files.length) {
            try {
              await refundsApi.sellerEvidence(refund.id, files);
            } catch (e) {
              showToast({ tone: "warning", title: "Answer sent, photos did not upload", detail: modalErrorMessage(e) });
            }
          }
          setContesting(false);
          showToast({ tone: "success", title: "Your answer was sent", detail: "An admin reads both sides and decides." });
          onChanged();
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            <TextArea label="Why you contest it" name="note" rows={4} maxChars={500} hint="At least 10 characters." disabled={busy} error={fieldErrors.note} data-seller-note="" />
            <label className="topup-proof-file" data-seller-media={files.length}>
              <span className="type-body font-semibold">Photos or videos (optional, up to {MAX_MEDIA})</span>
              <span className="type-body-sm text-paper-11">Photos up to 8 MB, videos up to 50 MB.</span>
              <input type="file" name="media" multiple accept={MEDIA_TYPES.join(",")} disabled={busy} onChange={(e) => setFiles(Array.from(e.target.files ?? []))} data-seller-media-input="" />
              {files.length > 0 && <span className="type-body-sm">{files.map((f) => f.name).join(", ")}</span>}
              {fieldErrors.media && (
                <span role="alert" className="type-body-sm text-critical-11" data-seller-media-error="">
                  {fieldErrors.media}
                </span>
              )}
            </label>
          </>
        )}
      </FormDialog>
    </div>
  );
}
