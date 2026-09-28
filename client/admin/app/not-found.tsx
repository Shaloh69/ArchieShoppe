import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-bg-0 p-6">
      <Card className="max-w-xl border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-4 p-8 text-center">
          <p className="text-5xl">🗂️</p>
          <h2 className="text-2xl font-semibold text-text-1">
            No admin page at that address
          </h2>
          <p className="text-sm text-text-2">
            The link is broken, or the page has moved. Nothing was changed on the
            platform.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button as={NextLink} href="/overview" className="focus-ring btn-cta">
              Go to dashboard
            </Button>
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
