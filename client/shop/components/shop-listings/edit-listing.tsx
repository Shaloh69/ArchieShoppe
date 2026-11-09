"use client";

// Reference: design/references/pages/shop-listings/ (and pages/shop-sell for the fields: the same labels, hints and limits)
//
// Phase 5E E8.4 (owner 2026-11-10: "Edit Listing ... add more stock, change price etc"): the seller edits a DRAFT or ACTIVE
// listing in components/modal's FormDialog, with the sell form's fields (elements/text-input, elements/select). Stock is not set
// here: units go into the locker through Restock, beside this action, so the opening is recorded. docs/decisions/listing-edit.md.

import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Select } from "@/components/select/select";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { itemsApi, type ApiItem } from "@/lib/api-client";
import { categories, conditions } from "@/lib/unithrift-mocks";

export function EditListingDialog({ item, open, onClose, onSaved }: { item: ApiItem; open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={`Edit ${item.title}`}
      description="Buyers see the changes at once. Orders already placed keep the price they were bought at."
      submitLabel="Save changes"
      data-listing-edit-dialog=""
      onSubmit={async (form) => {
        const d = new FormData(form);
        const title = String(d.get("title") ?? "").trim();
        const description = String(d.get("description") ?? "").trim();
        const priceText = String(d.get("price") ?? "").replace(/[₱,\s]/g, "");
        const price = Number(priceText);
        const errors: Record<string, string> = {};
        if (title.length < 3) errors.title = "At least 3 characters.";
        if (description.length < 10) errors.description = "At least 10 characters.";
        if (!priceText || !Number.isFinite(price) || price <= 0) errors.price = "A price above ₱0.";
        else if (price > 100000) errors.price = "Up to ₱100,000.";
        if (Object.keys(errors).length) throw new FormError(errors);
        try {
          await itemsApi.edit(item.id, {
            title,
            description,
            price: Math.round(price * 100) / 100,
            category: String(d.get("category")),
            condition: String(d.get("condition")),
          });
        } catch (e) {
          throw new Error(modalErrorMessage(e));
        }
        onSaved();
      }}
    >
      {({ fieldErrors, busy }) => (
        <>
          <TextField label="Title" name="title" defaultValue={item.title} maxLength={120} disabled={busy} error={fieldErrors.title} data-edit-title="" />
          <TextArea label="Description" name="description" defaultValue={item.description} rows={3} maxChars={600} disabled={busy} error={fieldErrors.description} data-edit-description="" />
          <TextField
            label="Price"
            name="price"
            inputMode="decimal"
            prefix="₱"
            defaultValue={String(Number(item.price))}
            hint="What you receive. The buyer also pays a service fee."
            disabled={busy}
            error={fieldErrors.price}
            data-edit-price=""
          />
          <Select label="Category" name="category" defaultValue={item.category} options={categories.map((c) => ({ value: c, label: c }))} disabled={busy} />
          <Select label="Condition" name="condition" defaultValue={item.condition} options={conditions.map((c) => ({ value: c.value, label: c.label }))} disabled={busy} />
        </>
      )}
    </FormDialog>
  );
}
