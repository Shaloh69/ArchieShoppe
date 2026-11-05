import { redirect } from "next/navigation";

// The balance card links here; the cash-out form lives on the wallet's Cash out tab.
export default function CashoutRedirect() {
  redirect("/wallet?tab=cashout");
}
