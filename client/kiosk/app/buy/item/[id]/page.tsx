"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardBody } from "@heroui/card";
import { Button } from "@heroui/button";

import { assetUrl, itemsApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
import { BUY_STEPS, KioskTaskLayout } from "@/components/unithrift/kiosk-task-screens";

export default function KioskBuyItemPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<ApiItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await itemsApi.getById(params.id);
        if (res.item.status !== "ACTIVE") {
          setNotFound(true);
          return;
        }
        setItem(res.item);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-2xl items-center justify-center">
        <KioskLoading label="Loading item…" />
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-2xl items-center">
        <Card className="w-full border border-status-danger-600/50 bg-surface-bg-2">
          <CardBody className="gap-4 p-8 text-center">
            <p className="text-2xl font-semibold text-status-danger-600">
              Item unavailable
            </p>
            <Button
              className="h-16 text-lg btn-cta"
              onPress={() => router.push("/buy/browse")}
            >
              Back to browse
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  // Phase 5B §5B.7. Template: design/templates/kiosk-buy-item.png (Dribbble "kiosk
  // product detail"): the photo large, then the facts a buyer decides on, the action low.
  return (
    <KioskTaskLayout
      actions={
        <div className="grid grid-cols-[1fr_2fr] gap-4">
          <Button
            className="h-20 bg-surface-bg-3 text-xl text-text-1 hover:bg-surface-bg-4"
            onPress={() => router.push("/buy/browse")}
          >
            Back
          </Button>
          <Button
            className="h-20 btn-cta text-xl font-semibold"
            onPress={() => router.push(`/buy/confirm?itemId=${item.id}`)}
          >
            Confirm purchase
          </Button>
        </div>
      }
      current={1}
      header={null}
      steps={BUY_STEPS}
    >
      <article className="overflow-hidden rounded-[2rem] border border-border-subtle bg-surface-bg-1 shadow-[0_24px_60px_-28px_rgba(46,42,36,0.35)]">
        {item.imageUrl ? (
          <img
            alt={item.title}
            className="aspect-[4/3] w-full object-cover"
            src={assetUrl(item.imageUrl)}
          />
        ) : (
          <div className="aspect-[4/3] bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
        )}
        <div className="space-y-5 p-8">
          <div className="flex flex-wrap gap-3">
            <span className="rounded-full bg-surface-bg-3 px-4 py-1.5 text-lg font-medium text-text-2">
              {conditionLabel(item.condition)}
            </span>
            {item.category ? (
              <span className="rounded-full border border-border-subtle px-4 py-1.5 text-lg font-medium text-text-2">
                {item.category}
              </span>
            ) : null}
          </div>
          <h1 className="text-5xl font-semibold tracking-tight text-text-1">{item.title}</h1>
          <div className="flex items-baseline gap-4">
            <p className="text-6xl font-bold text-brand-primary-800">
              {peso(item.displayPrice ?? Number(item.price))}
            </p>
            <p className="text-lg text-text-3">
              Includes {peso(item.serviceFee ?? 0)} service fee
            </p>
          </div>
          {item.description ? (
            <p className="text-xl leading-relaxed text-text-2">{item.description}</p>
          ) : null}
        </div>
      </article>
    </KioskTaskLayout>
  );
}
