"use client";

import { ReactNode } from "react";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import { LoadingStage, Mascot, Skeleton as DesignSystemSkeleton } from "@unithrift/design-system/react";

/**
 * Deliberately duplicated per-app (admin + shop), not moved into `packages/design-system`
 * — `<Button>`/`<Card>` both read `useProviderContext()` from `@heroui/system` for
 * provider-level defaults (`disableAnimation`, etc; checked the HeroUI source, unlike
 * `<Chip>`, which has no such read — that's why `<StatusChip/>`'s render shell DID
 * collapse). A design-system-local copy of those two would resolve a DIFFERENT physical
 * context instance than the app's own `<HeroUIProvider>` populates, silently falling back
 * to the context's own baked-in defaults instead — currently harmless (no app overrides
 * those defaults today) but the same class of risk already kept `<ConfirmModal/>` per-app.
 * Full reasoning: `docs/decisions/phase-5b-shared-component-duplication.md`. Both copies
 * are kept in lockstep by hand; `<Mascot/>` import below is identical in both.
 */

interface StateBlockProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyBlock({
  title,
  description,
  actionLabel,
  onAction,
}: StateBlockProps) {
  return (
    <Card className="border border-border-subtle bg-surface-bg-2">
      <CardBody className="flex items-center justify-center gap-4 p-8 text-center">
        <div className="flex flex-col items-center">
          <Mascot pose="idle" className="mb-2 h-16 w-16" />
          <h3 className="text-lg font-semibold text-text-1">{title}</h3>
          <p className="mt-2 max-w-lg text-sm text-text-2">{description}</p>
          {actionLabel && onAction ? (
            <Button className="focus-ring btn-cta mt-4" onPress={onAction}>
              {actionLabel}
            </Button>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}

export function ErrorBlock({
  title,
  description,
  actionLabel,
  onAction,
}: StateBlockProps) {
  return (
    <Card className="border border-status-danger-600/60 bg-surface-bg-2">
      <CardBody className="flex items-center justify-center gap-4 p-8 text-center">
        <div className="flex flex-col items-center">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            className="mb-2 text-status-danger-600"
            aria-hidden
          >
            <path
              d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a1.5 1.5 0 0 0 1.29 2.25h17.78A1.5 1.5 0 0 0 22.18 18L13.71 3.86a1.5 1.5 0 0 0-2.58 0Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h3 className="text-lg font-semibold text-status-danger-600">
            {title}
          </h3>
          <p className="mt-2 max-w-lg text-sm text-text-2">{description}</p>
          {actionLabel && onAction ? (
            <Button
              className="focus-ring mt-4 bg-status-danger-600 text-white hover:brightness-110"
              onPress={onAction}
            >
              {actionLabel}
            </Button>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * `label` (Phase 5B §5B.5) floats the shared tote-drop chip over the rows via
 * <LoadingStage/> — pass the same words the page's route-level loading.tsx uses, so the
 * two loading states hand over without the chip popping in or out.
 */
export function LoadingRows({ rows = 5, label }: { rows?: number; label?: string }) {
  const skeleton = <DesignSystemSkeleton variant="table-row" count={rows} />;
  return label ? <LoadingStage label={label}>{skeleton}</LoadingStage> : skeleton;
}

export function CardFrame({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="border border-border-subtle bg-surface-bg-2">
      <CardBody className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-text-1">{title}</h3>
            {subtitle ? (
              <p className="text-sm text-text-2">{subtitle}</p>
            ) : null}
          </div>
          {right}
        </div>
        {children}
      </CardBody>
    </Card>
  );
}
