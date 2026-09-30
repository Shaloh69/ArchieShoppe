import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-bg-0 p-6">
      <Card className="max-w-xl border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-4 p-8 text-center">
          <p className="text-5xl">🧾</p>
          <h2 className="text-2xl font-semibold text-text-1">
            This page isn&apos;t on the shelf
          </h2>
          <p className="text-sm text-text-2">
            The link that brought you here is broken, or the page has moved. Nothing on
            your account was affected.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button as={NextLink} href="/browse" className="focus-ring btn-cta">
              Browse listings
            </Button>
            <Button
              as={NextLink}
              href="/"
              variant="bordered"
              className="focus-ring border-border-strong text-text-2"
            >
              Go home
            </Button>
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
