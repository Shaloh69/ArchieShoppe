"use client";

import { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import { Chip } from "@heroui/chip";
import { Spinner } from "@heroui/spinner";

import { useAuth } from "@/contexts/auth-context";
import { assetUrl, itemsApi, type ApiItem } from "@/lib/api-client";
import { categories, conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";

export default function KioskBuyBrowsePage() {
  const { user } = useAuth();
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (category !== "all") params.category = category;
      const res = await itemsApi.browse(params);
      setItems(res.items);
    } catch (e) {
      // Distinct from "genuinely zero listings" — a dead API showing the same "No items
      // available" copy as a real empty catalogue told a buyer to give up when the fix was
      // just to retry. Same bug class already fixed on shop's /browse (Phase 2 §2.2).
      setItems([]);
      setError((e as Error).message || "Couldn't reach the server");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const balance = Number(user?.walletBalance ?? 0);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-text-1">Browse Items</h1>
        <Chip
          className="bg-brand-primary-200 px-2 py-1 text-sm text-text-inverse"
          radius="sm"
        >
          Balance {peso(balance)}
        </Chip>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          className={`h-16 px-6 text-lg ${
            category === "all"
              ? "bg-brand-primary-500 text-white"
              : "bg-surface-bg-2 text-text-2 hover:bg-surface-bg-3"
          }`}
          onPress={() => setCategory("all")}
        >
          All
        </Button>
        {categories.map((entry) => (
          <Button
            key={entry}
            className={`h-16 px-6 text-lg ${
              category === entry
                ? "bg-brand-primary-500 text-white"
                : "bg-surface-bg-2 text-text-2 hover:bg-surface-bg-3"
            }`}
            onPress={() => setCategory(entry)}
          >
            {entry}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <Card className="border border-status-danger-600/50 bg-surface-bg-2">
          <CardBody className="items-center gap-3 p-10 text-center">
            <p className="text-4xl">🔌</p>
            <p className="text-xl font-semibold text-text-1">
              Couldn&apos;t load listings
            </p>
            <p className="text-base text-text-2">{error}</p>
            <Button
              className="h-16 min-w-48 text-lg btn-cta"
              onPress={() => fetchItems()}
            >
              Try again
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className="border border-border-subtle bg-surface-bg-2"
            >
              <CardBody className="gap-3 p-5">
                {item.imageUrl ? (
                  <img
                    alt={item.title}
                    className="aspect-[16/10] w-full rounded-lg object-cover"
                    src={assetUrl(item.imageUrl)}
                  />
                ) : (
                  <div className="aspect-[16/10] rounded-lg bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
                )}
                <p className="text-xl font-semibold text-text-1">
                  {item.title}
                </p>
                <p className="text-sm text-text-2">
                  {conditionLabel(item.condition)}
                </p>
                <p className="text-2xl font-semibold text-brand-primary-800">
                  {peso(item.displayPrice ?? Number(item.price))}
                </p>
                <Button
                  as={NextLink}
                  className="h-16 text-lg btn-cta"
                  href={`/buy/item/${item.id}`}
                >
                  View
                </Button>
              </CardBody>
            </Card>
          ))}
          {items.length === 0 ? (
            <p className="col-span-full py-10 text-center text-text-2">
              No items available.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
