"use client";

// Reference: design/references/pages/shop-profile/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/avatar, form-layout, text-field, modal, status-pill, state-block, loading/skeletons.
//
// Profile: who you are (photo, name, email, role, member since), the shop in your numbers (wallet, orders, listings), one form for
// your name, photo and password, the student-ID verification (E11.5, verify-section.tsx), the seller switch for buyer accounts, and log out. Every change is read back from the API.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, FormSection, type FormErrorItem } from "@/components/form-layout/form-layout";
import { ConfirmDialog } from "@/components/modal/modal";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { StateBlock } from "@/components/state-block/state-block";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { PasswordField, TextField } from "@/components/text-field/text-field";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, ordersApi, usersApi } from "@/lib/api-client";

import { VerifySection, useVerification } from "./verify-section";

import "./shop-profile.css";

const ROLE_WORD = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" } as const;
const since = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "long", year: "numeric", timeZone: "Asia/Manila" });

interface Counts {
  orders: number | null;
  listings: number | null;
}

function useCounts(enabled: boolean, seller: boolean): Counts {
  const [c, setC] = useState<Counts>({ orders: null, listings: null });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    Promise.allSettled([ordersApi.myPurchases({ limit: "1" }), seller ? itemsApi.myListings({ limit: "1" }) : Promise.resolve(null)]).then(([o, l]) => {
      if (!live) return;
      setC({ orders: o.status === "fulfilled" ? o.value.total : null, listings: l.status === "fulfilled" && l.value ? l.value.total : null });
    });
    return () => {
      live = false;
    };
  }, [enabled, seller]);
  return c;
}

export function ShopProfile() {
  const { user, loading, refreshUser, logout } = useAuth();
  const router = useRouter();
  const counts = useCounts(!!user, user?.role !== "BUYER");
  const verify = useVerification(!!user);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrorItem[]>([]);
  const [refusal, setRefusal] = useState("");
  const [focusKey, setFocusKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [upgrade, setUpgrade] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) setName(user.fullName);
  }, [user?.id, user?.fullName]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ready once the student verification (E11.5) has answered too: it is part of the page, not a late arrival.
  const gate = loading ? "loading" : user ? (verify.state.kind === "loading" ? "loading" : "ready") : "signed-out";

  const save = async () => {
    setRefusal("");
    const list: FormErrorItem[] = [];
    if (!name.trim()) list.push({ name: "fullName", message: "Your name cannot be empty." });
    if (password && password.length < 8) list.push({ name: "newPassword", message: "A new password needs at least 8 characters." });
    if (list.length) {
      setErrors(list);
      setFocusKey((k) => k + 1);
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      const body: { fullName?: string; newPassword?: string } = {};
      if (name.trim() !== user?.fullName) body.fullName = name.trim();
      if (password) body.newPassword = password;
      if (!body.fullName && !body.newPassword) {
        showToast({ tone: "info", title: "Nothing to save", detail: "Change your name or enter a new password." });
        return;
      }
      await usersApi.updateMe(body);
      await refreshUser();
      setPassword("");
      showToast({ tone: "success", title: "Profile saved" });
    } catch (e) {
      setRefusal((e as Error).message || "Your changes were not saved.");
    } finally {
      setSaving(false);
    }
  };

  const photo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return showToast({ tone: "error", title: "Not an image", detail: "Choose a JPG or PNG." });
    setAvatarBusy(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      await usersApi.uploadAvatar(form);
      await refreshUser();
      showToast({ tone: "success", title: "Photo updated" });
    } catch (e) {
      showToast({ tone: "error", title: "Upload failed", detail: (e as Error).message });
    } finally {
      setAvatarBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const signOut = async () => {
    try {
      await logout();
      router.push("/auth/login");
    } catch {
      showToast({ tone: "error", title: "Could not log out", detail: "Please try again." });
    }
  };

  return (
    <div className="profile" data-profile-ready={gate}>
      <SiteNav />
      <main className="profile-main" id="main">
        {loading && (
          <SkeletonGroup label="Loading your profile" className="profile-skeleton">
            <Bone w="100%" h="7rem" />
            <Bone w="100%" h="5rem" />
            <Bone w="100%" h="12rem" />
          </SkeletonGroup>
        )}
        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to see your profile" action={{ label: "Log in", href: "/auth/login?next=/profile" }} data-profile-state="signed-out">
            Your name, photo and password are here once you are signed in.
          </StateBlock>
        )}

        {user && (
          <>
            <header className="profile-head surface-raised" data-profile-head="">
              <Avatar name={user.fullName} src={user.avatarUrl} size="xl" busy={avatarBusy} self />
              <div className="profile-who">
                <h1 className="type-title-2" data-profile-name="">
                  {user.fullName}
                </h1>
                <p className="type-body-sm text-paper-11">{user.email}</p>
                <p className="type-body-sm text-paper-11">
                  {ROLE_WORD[user.role]} · member since {since(user.createdAt)}
                </p>
                <input ref={fileRef} type="file" accept="image/*" hidden aria-label="Choose a profile photo" onChange={(e) => photo(e.target.files?.[0])} data-profile-photo-input="" />
                <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} loading={avatarBusy} data-profile-photo="">
                  Change photo
                </Button>
              </div>
            </header>

            <section className="profile-stats" aria-label="Your shop in numbers">
              <Link href="/wallet" className="profile-stat surface-raised" data-stat="wallet">
                <span className="type-title-3 tnum">{formatPeso(Number(user.walletBalance))}</span>
                <span className="type-body-sm text-paper-11">in your wallet</span>
              </Link>
              <Link href="/history" className="profile-stat surface-raised" data-stat="orders">
                <span className="type-title-3 tnum">{counts.orders ?? "–"}</span>
                <span className="type-body-sm text-paper-11">purchases</span>
              </Link>
              {user.role !== "BUYER" && (
                <Link href="/listings" className="profile-stat surface-raised" data-stat="listings">
                  <span className="type-title-3 tnum">{counts.listings ?? "–"}</span>
                  <span className="type-body-sm text-paper-11">listings</span>
                </Link>
              )}
            </section>

            <VerifySection verify={verify} />

            <FormLayout
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
              aria-label="Edit your profile"
              noValidate
              data-profile-form=""
            >
              <ErrorSummary errors={errors} message={refusal} focusKey={focusKey} />
              <FormSection legend="Your details" hint="Your name is shown to buyers and sellers. Leave the password blank to keep it.">
                <FormField width="medium">
                  <TextField label="Full name" name="fullName" value={name} onChange={(e) => setName(e.target.value)} error={errors.find((x) => x.name === "fullName")?.message} />
                </FormField>
                <FormField width="medium">
                  <PasswordField label="New password" name="newPassword" optional autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.find((x) => x.name === "newPassword")?.message} />
                </FormField>
              </FormSection>
              <FormActions>
                <Button type="submit" loading={saving} data-profile-save="">
                  Save changes
                </Button>
              </FormActions>
            </FormLayout>

            {user.role === "BUYER" && (
              <section className="profile-seller surface-raised" data-profile-seller="">
                <h2 className="type-title-3">Sell your own things</h2>
                <p className="type-body-sm text-paper-11">Switch to a seller account to list items in a campus locker. You keep everything you have bought.</p>
                <Button variant="secondary" onClick={() => setUpgrade(true)} data-profile-upgrade="">
                  Become a seller
                </Button>
              </section>
            )}

            <div className="profile-out">
              <Button variant="secondary" onClick={signOut} data-profile-logout="">
                Log out
              </Button>
            </div>

            <ConfirmDialog
              open={upgrade}
              onClose={() => setUpgrade(false)}
              title="Become a seller?"
              confirmLabel="Become a seller"
              data-profile-confirm=""
              onConfirm={async () => {
                await usersApi.upgradeToSeller();
                await refreshUser();
                showToast({ tone: "success", title: "You can sell now", detail: "List your first item from Sell." });
              }}
            >
              Your account becomes a seller account. Selling uses a locker rental, paid from your wallet when you list.
            </ConfirmDialog>
          </>
        )}
      </main>
    </div>
  );
}
