"use client";

import NextLink from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
} from "@heroui/drawer";
import { Input } from "@heroui/input";
import { Select, SelectItem } from "@heroui/select";
import { LoadingRows } from "@/components/unithrift/state-block";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";

import { StatusChip } from "@/components/unithrift/status-chip";
import { ResponsiveTable } from "@unithrift/design-system/react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { itemsApi, type ApiItem } from "@/lib/api-client";
import { conditions } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";

const listingStatuses = [
  "all",
  "DRAFT",
  "ACTIVE",
  "SOLD",
  "REMOVED",
  "PENDING",
];

export default function AdminListingsPage() {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const q = useDebouncedValue(query, 300).toLowerCase();

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await itemsApi.adminAll();
      setItems(res.items);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const filtered = useMemo(
    () =>
      items
        .filter((item) => (status === "all" ? true : item.status === status))
        .filter((item) => item.title.toLowerCase().includes(q)),
    [items, q, status],
  );

  const selected = filtered.find((item) => item.id === selectedId) ?? null;

  const handleApprove = async (item: ApiItem) => {
    try {
      await itemsApi.activate(item.id);
      notifySuccess({
        title: "Listing approved",
        description: `${item.title} is now active.`,
      });
      fetchItems();
    } catch (e) {
      notifyError({
        title: "Approve failed",
        description: (e as Error).message,
      });
    }
  };

  const handleRemove = async (item: ApiItem) => {
    try {
      await itemsApi.remove(item.id);
      notifySuccess({
        title: "Listing removed",
        description: `${item.title} has been removed.`,
      });
      setSelectedId(null);
      fetchItems();
    } catch (e) {
      notifyError({
        title: "Remove failed",
        description: (e as Error).message,
      });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-text-1">
          Listings Moderation
        </h1>
        <p className="text-sm text-text-2">
          Approve, remove, or request edits to marketplace listings.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Input
          classNames={{
            inputWrapper: "bg-surface-bg-3 border border-border-subtle",
          }}
          label="Search"
          labelPlacement="outside"
          placeholder="Search listing title..."
          value={query}
          onValueChange={setQuery}
        />
        <Select
          classNames={{
            trigger: "bg-surface-bg-3 border border-border-subtle",
          }}
          label="Status"
          labelPlacement="outside"
          selectedKeys={[status]}
          onSelectionChange={(keys) =>
            setStatus(Array.from(keys)[0]?.toString() || "all")
          }
        >
          {listingStatuses.map((entry) => (
            <SelectItem key={entry}>
              {entry === "all" ? "All statuses" : entry}
            </SelectItem>
          ))}
        </Select>
      </div>

      {loading ? (
        <LoadingRows rows={5} label="Loading listings…" />
      ) : (
        <ResponsiveTable>
          <Table
            aria-label="Admin listings moderation table"
            classNames={{
              base: "border border-border-subtle rounded-xl bg-surface-bg-2 min-w-[940px]",
              th: "bg-surface-bg-3 text-text-2",
              tr: "border-b border-border-subtle hover:bg-brand-primary-50",
              td: "text-text-2",
            }}
          >
            <TableHeader>
              <TableColumn>ITEM ID</TableColumn>
              <TableColumn>TITLE</TableColumn>
              <TableColumn>SELLER</TableColumn>
              <TableColumn>PRICE</TableColumn>
              <TableColumn>SLOT</TableColumn>
              <TableColumn>STATUS</TableColumn>
              <TableColumn>ACTION</TableColumn>
            </TableHeader>
            <TableBody
              items={filtered}
              emptyContent="No listings match filters."
            >
              {(item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.id.slice(0, 10)}…</TableCell>
                  <TableCell>
                    {/* Phase 5E E11.4: the listing review (every photo, the drop-off photo, approve / reject with a reason) is a page
                        of its own. Inherits the cell's look (underline on hover only), so the list keeps its baseline. */}
                    <NextLink href={`/listings/${item.id}`} className="hover:underline focus-visible:underline" data-listing-review-link={item.id}>
                      {item.title}
                    </NextLink>
                  </TableCell>
                  <TableCell>
                    {item.seller?.fullName ?? item.sellerId}
                  </TableCell>
                  <TableCell>{peso(Number(item.price))}</TableCell>
                  <TableCell>{item.slotId ?? "N/A"}</TableCell>
                  <TableCell>
                    <StatusChip kind="item" value={item.status} />
                  </TableCell>
                  <TableCell>
                    <Button
                      className="btn-brand"
                      size="sm"
                      onPress={() => setSelectedId(item.id)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ResponsiveTable>
      )}

      <Drawer
        isOpen={Boolean(selected)}
        placement="right"
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DrawerContent className="border-l border-border-subtle bg-surface-bg-2">
          <DrawerHeader className="text-text-1">Listing review</DrawerHeader>
          <DrawerBody>
            {selected ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-border-subtle bg-surface-bg-3 p-3 text-sm text-text-2">
                  <p className="text-text-1">{selected.title}</p>
                  <p>
                    Seller: {selected.seller?.fullName ?? selected.sellerId}
                  </p>
                  <p>Description: {selected.description}</p>
                  <p>Category: {selected.category}</p>
                  <p>
                    Condition:{" "}
                    {conditions.find((c) => c.value === selected.condition)?.label ??
                      selected.condition}
                  </p>
                  <p>Price: {peso(Number(selected.price))}</p>
                  <p>Status: {selected.status}</p>
                </div>
                <div className="grid gap-2">
                  {/*
                    PENDING means "held for an in-progress order" (orderService sets it),
                    not "awaiting moderation" — activateItem only ever accepts DRAFT and
                    would 400 here. Approve is for DRAFT items only.
                  */}
                  {selected.status === "DRAFT" ? (
                    <Button
                      className="bg-status-success-600 text-white hover:brightness-110"
                      onPress={() => handleApprove(selected)}
                    >
                      Approve
                    </Button>
                  ) : null}
                  <Button
                    className="bg-status-danger-600 text-white hover:brightness-110"
                    onPress={() => handleRemove(selected)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : null}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
