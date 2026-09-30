import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-lg border border-border-subtle bg-surface-bg-2">
        <CardBody className="space-y-5 p-10 text-center">
          <p className="text-6xl">🧭</p>
          <h2 className="text-3xl font-bold text-text-1">
            That screen doesn&apos;t exist
          </h2>
          <p className="text-lg text-text-2">
            Let&apos;s get you back to the start.
          </p>
          <Button
            as={NextLink}
            href="/welcome"
            className="focus-ring btn-cta h-16 w-full text-lg"
          >
            Back to start
          </Button>
        </CardBody>
      </Card>
    </main>
  );
}
