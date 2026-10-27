"use client";

import { Button } from "@heroui/button";

/**
 * Real charset from `server/src/utils/codeGenerator.ts` — both `personalCode` and
 * `sellerCode` are drawn from this, uppercase letters minus I/O (look like 1/0) plus
 * digits 2-9 (skip 0/1 for the same reason). A digits-only keypad — what `/sell/code`
 * shipped with originally — can never produce a real code like "SNZRNW": every seeded
 * example code contains letters. Rows follow CHARSET's own order so this stays correct
 * by construction if the charset ever changes.
 */
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROWS = [
  CHARSET.slice(0, 8),
  CHARSET.slice(8, 16),
  CHARSET.slice(16, 24),
  CHARSET.slice(24, 32),
];

export function AlphaKeypad({
  value,
  onChange,
  maxLength = 6,
  disabled = false,
}: {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  disabled?: boolean;
}) {
  const append = (ch: string) => {
    if (value.length >= maxLength) return;
    onChange(value + ch);
  };
  const backspace = () => onChange(value.slice(0, -1));

  return (
    <div className="space-y-3">
      {ROWS.map((row) => (
        <div key={row} className="grid grid-cols-8 gap-2.5">
          {row.split("").map((ch) => (
            // Phase 5B §5B.7: 80px keys with a pressed-in bottom edge, so a tap reads as
            // pressing a physical key (template: design/templates/kiosk-buy.png).
            <Button
              key={ch}
              isDisabled={disabled || value.length >= maxLength}
              className="keypad-key h-20 min-w-16 btn-cta text-3xl font-semibold"
              onPress={() => append(ch)}
            >
              {ch}
            </Button>
          ))}
        </div>
      ))}
      <Button
        isDisabled={disabled || value.length === 0}
        className="h-20 w-full bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
        onPress={backspace}
      >
        ⌫ Backspace
      </Button>
    </div>
  );
}
