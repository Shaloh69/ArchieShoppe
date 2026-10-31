"use client";

// Reference: design/references/shop/elements/avatar/
//
// A person: their photo in a circle, or their initials, or a bare figure when the name has no
// letters to take (Radix fallbacks, ref-02). Every local account has no photo, so the initials are
// the main case: the shop's manila with ink letters, a hand-lettered name tag, never a colour per
// person (each hue in this palette means something). Your own avatar is solid ink (Radix soft and
// solid, ref-03). People are circles (shadcn, ref-04); a group overlaps with a ring of the surface
// colour; a person line is avatar, bold name, muted detail (Radix card, ref-05). Decorative by
// default: a name always sits next to it. Styles in avatar.css.
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import { photoUrl } from "@/components/imagery/item-photo";

import "./avatar.css";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";
export type AvatarState = "none" | "loading" | "loaded" | "broken" | "nameless";

export interface Person {
  id?: string;
  fullName: string;
  avatarUrl?: string | null;
}

// Any letter in any script ("É", "Ñ"); built at runtime because the shop's TS target predates the u flag.
const LETTER = new RegExp("\\p{L}", "u");

/** "Shem Joshua M. Dumpor" → "SD", "Karl C." → "KC", "Admin" → "A"; "" when there are no letters. */
export function initials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((w) => Array.from(w).find((ch) => LETTER.test(ch)))
    .filter((ch): ch is string => !!ch);
  if (!words.length) return "";
  const pair = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  return pair.map((ch) => ch.toLocaleUpperCase()).join("");
}

export interface AvatarFrameProps {
  name: string;
  src?: string | null;
  state: AvatarState;
  size?: AvatarSize;
  /** Your own avatar: solid ink instead of manila. */
  self?: boolean;
  /** An upload is running: a turning ring over the circle. */
  busy?: boolean;
  /** Standalone (no name beside it): the circle is an image named after the person. */
  label?: boolean;
  imgRef?: React.Ref<HTMLImageElement>;
  onLoad?: () => void;
  onError?: () => void;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** The circle in a given state. Avatar below drives the state from the real photo. */
export function AvatarFrame({ name, src, state, size = "md", self, busy, label, imgRef, onLoad, onError, className = "", ...data }: AvatarFrameProps) {
  const letters = initials(name);
  const showImg = !!src && (state === "loading" || state === "loaded");
  const a11y = label ? { role: "img", "aria-label": name.trim() || "Someone" } : { "aria-hidden": true as const };
  return (
    <span
      {...data}
      {...a11y}
      className={`avatar ${className}`}
      data-size={size}
      data-state={state}
      data-self={self ? "" : undefined}
      data-letters={letters.length || undefined}
      aria-busy={busy || undefined}
    >
      {letters ? (
        <span className="avatar-initials">{letters}</span>
      ) : (
        <span className="avatar-glyph">
          <Icon name="person" size="md" weight="fill" />
        </span>
      )}
      {showImg && (
        // A plain <img>: avatars come from /media through the app's own proxy (item-photo's photoUrl).
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={photoUrl(src!)}
          alt=""
          decoding="async"
          onLoad={onLoad}
          onError={onError}
          className="avatar-img"
          data-loaded={state === "loaded"}
        />
      )}
      {busy && <span className="avatar-busy" />}
    </span>
  );
}

export interface AvatarProps extends Omit<AvatarFrameProps, "state" | "imgRef" | "onLoad" | "onError"> {}

function restingState(name: string, src?: string | null): AvatarState {
  if (src) return "loading";
  return initials(name) ? "none" : "nameless";
}

/** A person's avatar: their photo once it loads, their initials until then and if it never does. */
export function Avatar(props: AvatarProps) {
  const { name, src } = props;
  const [state, setState] = useState<AvatarState>(restingState(name, src));
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setState(restingState(name, src));
    if (!src) return;
    // A cached image can finish before hydration attaches onLoad; read it directly.
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? "loaded" : "broken");
  }, [name, src]);

  return <AvatarFrame {...props} state={state} imgRef={img} onLoad={() => setState("loaded")} onError={() => setState("broken")} />;
}

export interface AvatarStackProps {
  people: Person[];
  /** The API's count when `people` is one page of it; defaults to people.length. */
  total?: number;
  /** Starts the stack's name: "Reviewed by" → "Reviewed by Ana V., Karl C. and 3 others". */
  label: string;
  max?: number;
  size?: Extract<AvatarSize, "xs" | "sm" | "md">;
  /** The id of the person looking, whose avatar is ink. */
  selfId?: string;
  /** The paper the stack sits on: each avatar's ring is that colour, so the overlap reads as a cut. */
  ring?: "paper-1" | "paper-2" | "paper-3";
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

function listNames(names: string[], others: number) {
  const parts = others > 0 ? [...names, `${others} ${others === 1 ? "other" : "others"}`] : names;
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** A few people overlapping, then "+N": one image to a screen reader, named with its people. */
export function AvatarStack({ people, total, label, max = 3, size = "sm", selfId, ring = "paper-1", className = "", ...data }: AvatarStackProps) {
  const count = Math.max(total ?? people.length, people.length);
  const shown = people.slice(0, count > max ? max : count);
  const rest = count - shown.length;
  return (
    <span
      {...data}
      role="img"
      aria-label={`${label} ${listNames(shown.map((p) => p.fullName.trim() || "someone"), rest)}`}
      className={`avatar-stack ${className}`}
      data-size={size}
      data-ring={ring}
      data-count={count}
    >
      {shown.map((p, i) => (
        <Avatar key={p.id ?? i} name={p.fullName} src={p.avatarUrl} size={size} self={!!selfId && p.id === selfId} />
      ))}
      {rest > 0 && (
        <span aria-hidden className="avatar avatar-more" data-size={size}>
          <span className="avatar-initials">+{rest > 99 ? 99 : rest}</span>
        </span>
      )}
    </span>
  );
}

export interface PersonLineProps {
  person: Person;
  /** The muted second line: "4.6 ★ · 5 reviews", "Seller since Oct 2026". */
  detail?: ReactNode;
  size?: Extract<AvatarSize, "sm" | "md">;
  self?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** Avatar, then the name in bold over a muted detail line. */
export function PersonLine({ person, detail, size = "md", self, className = "", ...data }: PersonLineProps) {
  return (
    <span {...data} className={`person-line ${className}`} data-size={size}>
      <Avatar name={person.fullName} src={person.avatarUrl} size={size} self={self} />
      <span className="person-line-text">
        <span className="person-line-name">{person.fullName.trim() || "Someone"}</span>
        {detail && <span className="person-line-detail">{detail}</span>}
      </span>
    </span>
  );
}
