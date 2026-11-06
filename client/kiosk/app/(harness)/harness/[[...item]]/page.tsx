import Link from "next/link";
import { notFound } from "next/navigation";

import { HARNESS } from "@/harness/registry";
import { QA_MODE } from "@/lib/qa-mode";

/**
 * Phase 5D §5D.1: /harness lists this app's registered items, /harness/<kind>/<item>
 * renders one in isolation for its visual and works gate. A production build serves it
 * only in QA mode; anywhere else it does not exist.
 */
export default async function HarnessPage({ params }: { params: Promise<{ item?: string[] }> }) {
  if (process.env.NODE_ENV === "production" && !QA_MODE) notFound();
  const { item } = await params;

  if (!item?.length) {
    return (
      <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 20, marginBottom: 12 }}>Harness</h1>
        <ul>
          {Object.entries(HARNESS).map(([key, entry]) => (
            <li key={key}>
              <Link href={`/harness/${key}`}>{entry.title}</Link> <code>{entry.reference}</code>
            </li>
          ))}
        </ul>
        {Object.keys(HARNESS).length === 0 && <p>No items registered yet.</p>}
      </main>
    );
  }

  const key = item.join("/");
  const entry = HARNESS[key];
  if (!entry) notFound();
  const Item = entry.component;

  return (
    <div data-harness={key}>
      <Item />
    </div>
  );
}
