import { redirect } from "next/navigation";

// The balance card links here; the top-up form lives on the wallet's Top up tab.
export default function TopUpRedirect() {
  redirect("/wallet?tab=topup");
}
